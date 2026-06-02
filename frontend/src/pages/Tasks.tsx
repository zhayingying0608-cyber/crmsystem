//任务管理
import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Input,
  Space,
  Modal,
  Form,
  Select,
  Tag,
  message,
  Popconfirm,
  DatePicker,
  Drawer,
  Descriptions,
  Upload
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined, CheckOutlined, DownloadOutlined, UploadOutlined, CheckSquareOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;

const Tasks: React.FC = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ status: '', priority: '', type: '' });
  const [importVisible, setImportVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, [pagination.current, pagination.pageSize, searchText, filters]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchText,
        ...filters
      };
      const response = await api.get('/tasks', { params });
      setTasks(response.data.tasks);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取任务列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingTask(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingTask(record);
    form.setFieldsValue({
      ...record,
      dueDate: record.dueDate ? dayjs(record.dueDate) : null,
      reminder: record.reminder?.date ? dayjs(record.reminder.date) : null
    });
    setModalVisible(true);
  };

  const handleView = async (record: any) => {
    try {
      const response = await api.get(`/tasks/${record._id}`);
      setSelectedTask(response.data);
      setDetailVisible(true);
    } catch (error: any) {
      message.error('获取任务详情失败');
    }
  };

  const handleComplete = async (id: string) => {
    try {
      await api.put(`/tasks/${id}`, { status: '已完成' });
      message.success('任务已完成');
      fetchTasks();
    } catch (error: any) {
      message.error('操作失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/tasks/${id}`);
      message.success('删除成功');
      fetchTasks();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const submitData = {
        ...values,
        dueDate: values.dueDate ? values.dueDate.toISOString() : null,
        reminder: values.reminder ? {
          enabled: true,
          date: values.reminder.toISOString()
        } : null
      };
      if (editingTask) {
        await api.put(`/tasks/${editingTask._id}`, submitData);
        message.success('更新成功');
      } else {
        await api.post('/tasks', submitData);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchTasks();
    } catch (error: any) {
      message.error(editingTask ? '更新失败' : '创建失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的任务');
      return;
    }
    try {
      await api.delete('/tasks/batch/delete', { data: { ids: selectedRowKeys } });
      message.success(`成功删除 ${selectedRowKeys.length} 个任务`);
      setSelectedRowKeys([]);
      fetchTasks();
    } catch (error: any) {
      message.error('批量删除失败');
    }
  };

  const handleBatchUpdate = async (field: string, value: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要更新的任务');
      return;
    }
    try {
      if (field === 'status') {
        await api.put('/tasks/batch/update-status', {
          ids: selectedRowKeys,
          status: value
        });
      }
      message.success(`成功更新 ${selectedRowKeys.length} 个任务`);
      setSelectedRowKeys([]);
      fetchTasks();
    } catch (error: any) {
      message.error('批量更新失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/tasks/export', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `任务数据_${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('导出成功');
    } catch (error: any) {
      message.error('导出失败');
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await api.get('/tasks/import/template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '任务导入模板.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success('模板下载成功');
    } catch (error: any) {
      message.error('模板下载失败');
    }
  };

  const handleImport = async () => {
    if (!importFile) {
      message.warning('请选择要导入的文件');
      return;
    }
    
    setImportLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      
      const response = await api.post('/tasks/import', formData);
      
      message.success(response.data.message);
      setImportVisible(false);
      setImportFile(null);
      fetchTasks();
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败');
    } finally {
      setImportLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    const colors: any = {
      '低': 'default',
      '中': 'blue',
      '高': 'orange',
      '紧急': 'red'
    };
    return colors[priority] || 'default';
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      '待处理': 'default',
      '进行中': 'processing',
      '已完成': 'success',
      '已取消': 'error'
    };
    return colors[status] || 'default';
  };

  const isOverdue = (dueDate: string, status: string) => {
    if (status === '已完成' || !dueDate) return false;
    return dayjs(dueDate).isBefore(dayjs(), 'day');
  };

  const columns = [
    {
      title: '任务标题',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: any) => (
        <Space>
          <span>{text}</span>
          {isOverdue(record.dueDate, record.status) && (
            <Tag color="red">逾期</Tag>
          )}
        </Space>
      )
    },
    {
      title: '任务类型',
      dataIndex: 'type',
      key: 'type'
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      render: (priority: string) => (
        <Tag color={getPriorityColor(priority)}>{priority}</Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>{status}</Tag>
      )
    },
    {
      title: '截止日期',
      dataIndex: 'dueDate',
      key: 'dueDate',
      render: (date: string, record: any) => {
        if (!date) return '-';
        const overdue = isOverdue(date, record.status);
        return (
          <span style={{ color: overdue ? 'red' : 'inherit' }}>
            {dayjs(date).format('YYYY-MM-DD')}
          </span>
        );
      }
    },
    {
      title: '负责人',
      dataIndex: 'assignedToName',
      key: 'assignedToName'
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleView(record)}
          >
            详情
          </Button>
          {record.status !== '已完成' && (
            <Button
              type="link"
              icon={<CheckOutlined />}
              onClick={() => handleComplete(record._id)}
            >
              完成
            </Button>
          )}
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这个任务吗？"
            onConfirm={() => handleDelete(record._id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  const rowSelection = {
    selectedRowKeys,
    onChange: (keys: React.Key[]) => setSelectedRowKeys(keys)
  };

  return (
    <div>
      <PageHeader
        pill="Tasks"
        pillIcon={<CheckSquareOutlined />}
        title="任务管理"
        gradientSuffix="· Task"
        subtitle="个人与团队任务分派、跟进与逾期提醒。"
        accent="amber"
      />
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Space wrap>
          <LabeledFilterItem label="关键词：" minWidth={360}>
            <Input
              placeholder="搜索任务标题或描述"
              prefix={<SearchOutlined />}
              style={{ width: 300 }}
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
              allowClear
            />
          </LabeledFilterItem>
          <LabeledFilterItem label="任务状态：" minWidth={230}>
            <Select
              placeholder="任务状态"
              style={{ width: 150 }}
              allowClear
              value={filters.status}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, status: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="待处理">待处理</Option>
              <Option value="进行中">进行中</Option>
              <Option value="已完成">已完成</Option>
              <Option value="已取消">已取消</Option>
            </Select>
          </LabeledFilterItem>
          <LabeledFilterItem label="优先级：" minWidth={230}>
            <Select
              placeholder="优先级"
              style={{ width: 150 }}
              allowClear
              value={filters.priority}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, priority: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="低">低</Option>
              <Option value="中">中</Option>
              <Option value="高">高</Option>
              <Option value="紧急">紧急</Option>
            </Select>
          </LabeledFilterItem>
          <LabeledFilterItem label="任务类型：" minWidth={230}>
            <Select
              placeholder="任务类型"
              style={{ width: 150 }}
              allowClear
              value={filters.type}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, type: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="客户跟进">客户跟进</Option>
              <Option value="合同处理">合同处理</Option>
              <Option value="订单处理">订单处理</Option>
              <Option value="产品开发">产品开发</Option>
              <Option value="会议">会议</Option>
              <Option value="其他">其他</Option>
            </Select>
          </LabeledFilterItem>
          {selectedRowKeys.length > 0 && (
            <Space>
              <Popconfirm
                title={`确定删除选中的 ${selectedRowKeys.length} 个任务吗？`}
                onConfirm={handleBatchDelete}
              >
                <Button danger>批量删除</Button>
              </Popconfirm>
              <Select
                placeholder="批量设置状态"
                style={{ width: 150 }}
                onSelect={(value) => handleBatchUpdate('status', value)}
              >
                <Option value="进行中">进行中</Option>
                <Option value="已完成">已完成</Option>
                <Option value="已取消">已取消</Option>
              </Select>
            </Space>
          )}
        </Space>
        <Space>
          <Button icon={<DownloadOutlined />} onClick={handleExport}>
            导出
          </Button>
          <Button icon={<UploadOutlined />} onClick={() => setImportVisible(true)}>
            导入
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            新增任务
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={tasks}
        rowKey="_id"
        loading={loading}
        rowSelection={rowSelection}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`
        }}
        onChange={(pagination) => {
          setPagination(prev => ({
            ...prev,
            current: pagination.current || 1,
            pageSize: pagination.pageSize || 10
          }));
        }}
      />

      <Modal
        title={editingTask ? '编辑任务' : '新增任务'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={800}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="title"
            label="任务标题"
            rules={[{ required: true, message: '请输入任务标题' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="description" label="任务描述">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item
            name="type"
            label="任务类型"
            rules={[{ required: true, message: '请选择任务类型' }]}
            initialValue="其他"
          >
            <Select>
              <Option value="客户跟进">客户跟进</Option>
              <Option value="合同处理">合同处理</Option>
              <Option value="订单处理">订单处理</Option>
              <Option value="产品开发">产品开发</Option>
              <Option value="会议">会议</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="priority"
            label="优先级"
            rules={[{ required: true, message: '请选择优先级' }]}
            initialValue="中"
          >
            <Select>
              <Option value="低">低</Option>
              <Option value="中">中</Option>
              <Option value="高">高</Option>
              <Option value="紧急">紧急</Option>
            </Select>
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="待处理">
            <Select>
              <Option value="待处理">待处理</Option>
              <Option value="进行中">进行中</Option>
              <Option value="已完成">已完成</Option>
              <Option value="已取消">已取消</Option>
            </Select>
          </Form.Item>
          <Form.Item name="dueDate" label="截止日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reminder" label="提醒时间">
            <DatePicker showTime style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="任务详情"
        placement="right"
        width={800}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
      >
        {selectedTask && (
          <Descriptions column={2} bordered>
            <Descriptions.Item label="任务标题">{selectedTask.title}</Descriptions.Item>
            <Descriptions.Item label="任务类型">{selectedTask.type}</Descriptions.Item>
            <Descriptions.Item label="优先级">
              <Tag color={getPriorityColor(selectedTask.priority)}>{selectedTask.priority}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={getStatusColor(selectedTask.status)}>{selectedTask.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="截止日期">
              {selectedTask.dueDate ? dayjs(selectedTask.dueDate).format('YYYY-MM-DD') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="负责人">{selectedTask.assignedToName || '-'}</Descriptions.Item>
            {selectedTask.description && (
              <Descriptions.Item label="任务描述" span={2}>{selectedTask.description}</Descriptions.Item>
            )}
            {selectedTask.notes && (
              <Descriptions.Item label="备注" span={2}>{selectedTask.notes}</Descriptions.Item>
            )}
            {selectedTask.completedAt && (
              <Descriptions.Item label="完成时间">
                {dayjs(selectedTask.completedAt).format('YYYY-MM-DD HH:mm')}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>

      <Modal
        title="导入任务数据"
        open={importVisible}
        onOk={handleImport}
        onCancel={() => {
          setImportVisible(false);
          setImportFile(null);
        }}
        confirmLoading={importLoading}
        okText="导入"
        cancelText="取消"
      >
        <div style={{ marginBottom: 16 }}>
          <p>请选择要导入的Excel文件（.xlsx格式）</p>
          <Button
            type="link"
            icon={<DownloadOutlined />}
            style={{ paddingLeft: 0 }}
            onClick={handleDownloadTemplate}
          >
            下载导入模板
          </Button>
          <Upload
            beforeUpload={(file) => {
              setImportFile(file);
              return false;
            }}
            accept=".xlsx,.xls"
            maxCount={1}
            onRemove={() => setImportFile(null)}
          >
            <Button icon={<UploadOutlined />}>选择文件</Button>
          </Upload>
          {importFile && (
            <div style={{ marginTop: 8, color: '#666' }}>
              已选择: {importFile.name}
            </div>
          )}
        </div>
        <div style={{ fontSize: 12, color: '#999' }}>
          <p>导入说明：</p>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            <li>第一行应为表头，系统会自动识别</li>
            <li>必填字段：任务标题、任务类型、优先级、状态</li>
            <li>日期格式：YYYY-MM-DD</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default Tasks;
