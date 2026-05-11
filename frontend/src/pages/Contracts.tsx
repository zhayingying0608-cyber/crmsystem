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
  InputNumber,
  DatePicker,
  Drawer,
  Descriptions,
  Upload
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined, DownloadOutlined, UploadOutlined, FileProtectOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';

const { Option } = Select;
const { RangePicker } = DatePicker;

const Contracts: React.FC = () => {
  const [contracts, setContracts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingContract, setEditingContract] = useState<any>(null);
  const [selectedContract, setSelectedContract] = useState<any>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ status: '', type: '' });
  const [importVisible, setImportVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    fetchContracts();
    fetchCustomers();
  }, [pagination.current, pagination.pageSize, searchText, filters]);

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers', { params: { page: 1, limit: 1000 } });
      setCustomers(response.data.customers);
    } catch (error) {
      // 忽略错误
    }
  };

  const fetchContracts = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchText,
        ...filters
      };
      const response = await api.get('/contracts', { params });
      setContracts(response.data.contracts);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取合同列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingContract(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingContract(record);
    form.setFieldsValue({
      ...record,
      startDate: record.startDate ? dayjs(record.startDate) : null,
      endDate: record.endDate ? dayjs(record.endDate) : null,
      signedDate: record.signedDate ? dayjs(record.signedDate) : null
    });
    setModalVisible(true);
  };

  const handleView = async (record: any) => {
    try {
      const response = await api.get(`/contracts/${record._id}`);
      setSelectedContract(response.data);
      setDetailVisible(true);
    } catch (error: any) {
      message.error('获取合同详情失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/contracts/${id}`);
      message.success('删除成功');
      fetchContracts();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const submitData = {
        ...values,
        startDate: values.startDate ? values.startDate.toISOString() : null,
        endDate: values.endDate ? values.endDate.toISOString() : null,
        signedDate: values.signedDate ? values.signedDate.toISOString() : null
      };
      if (editingContract) {
        await api.put(`/contracts/${editingContract._id}`, submitData);
        message.success('更新成功');
      } else {
        await api.post('/contracts', submitData);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchContracts();
    } catch (error: any) {
      message.error(editingContract ? '更新失败' : '创建失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的合同');
      return;
    }
    try {
      await api.delete('/contracts/batch/delete', { data: { ids: selectedRowKeys } });
      message.success(`成功删除 ${selectedRowKeys.length} 个合同`);
      setSelectedRowKeys([]);
      fetchContracts();
    } catch (error: any) {
      message.error('批量删除失败');
    }
  };

  const handleBatchUpdate = async (field: string, value: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要更新的合同');
      return;
    }
    try {
      if (field === 'status') {
        await api.put('/contracts/batch/update-status', {
          ids: selectedRowKeys,
          status: value
        });
      }
      message.success(`成功更新 ${selectedRowKeys.length} 个合同`);
      setSelectedRowKeys([]);
      fetchContracts();
    } catch (error: any) {
      message.error('批量更新失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/contracts/export', {
        params: filters,
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `合同数据_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      const response = await api.get('/contracts/import/template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '合同导入模板.xlsx');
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

      const response = await api.post('/contracts/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      message.success(response.data.message);
      setImportVisible(false);
      setImportFile(null);
      fetchContracts();
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败');
    } finally {
      setImportLoading(false);
    }
  };

  const columns = [
    {
      title: '合同编号',
      dataIndex: 'contractNumber',
      key: 'contractNumber'
    },
    {
      title: '合同名称',
      dataIndex: 'title',
      key: 'title'
    },
    {
      title: '客户',
      dataIndex: 'customerName',
      key: 'customerName'
    },
    {
      title: '合同类型',
      dataIndex: 'type',
      key: 'type'
    },
    {
      title: '合同金额',
      dataIndex: 'amount',
      key: 'amount',
      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
    },
    {
      title: '开始日期',
      dataIndex: 'startDate',
      key: 'startDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '结束日期',
      dataIndex: 'endDate',
      key: 'endDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const colors: any = {
          '草稿': 'default',
          '待审核': 'orange',
          '已签署': 'blue',
          '执行中': 'green',
          '已完成': 'success',
          '已终止': 'red'
        };
        return <Tag color={colors[status]}>{status}</Tag>;
      }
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
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这个合同吗？"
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
        pill="Contracts"
        pillIcon={<FileProtectOutlined />}
        title="合同管理"
        gradientSuffix="· Contract"
        subtitle="合同签订、归档、履约与到期提醒。"
        accent="emerald"
      />
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Space wrap>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ whiteSpace: 'nowrap' }}>关键词：</span>
            <Input
              placeholder="搜索合同编号、名称或客户"
              prefix={<SearchOutlined />}
              style={{ width: 300 }}
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
              allowClear
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ whiteSpace: 'nowrap' }}>合同状态：</span>
            <Select
              placeholder="合同状态"
              style={{ width: 150 }}
              allowClear
              value={filters.status}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, status: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="草稿">草稿</Option>
              <Option value="待审核">待审核</Option>
              <Option value="已签署">已签署</Option>
              <Option value="执行中">执行中</Option>
              <Option value="已完成">已完成</Option>
              <Option value="已终止">已终止</Option>
            </Select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ whiteSpace: 'nowrap' }}>合同类型：</span>
            <Select
              placeholder="合同类型"
              style={{ width: 150 }}
              allowClear
              value={filters.type}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, type: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="销售合同">销售合同</Option>
              <Option value="服务合同">服务合同</Option>
              <Option value="框架合同">框架合同</Option>
              <Option value="其他">其他</Option>
            </Select>
          </div>
          {selectedRowKeys.length > 0 && (
            <Space>
              <Popconfirm
                title={`确定删除选中的 ${selectedRowKeys.length} 个合同吗？`}
                onConfirm={handleBatchDelete}
              >
                <Button danger>批量删除</Button>
              </Popconfirm>
              <Select
                placeholder="批量设置状态"
                style={{ width: 150 }}
                onSelect={(value) => handleBatchUpdate('status', value)}
              >
                <Option value="待审核">待审核</Option>
                <Option value="已签署">已签署</Option>
                <Option value="执行中">执行中</Option>
                <Option value="已完成">已完成</Option>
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
            新增合同
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={contracts}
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
        title={editingContract ? '编辑合同' : '新增合同'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={800}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="customerId"
            label="客户"
            rules={[{ required: true, message: '请选择客户' }]}
          >
            <Select placeholder="选择客户" showSearch optionFilterProp="children">
              {customers.map((customer: any) => (
                <Option key={customer._id} value={customer._id}>
                  {customer.name} - {customer.company}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="title"
            label="合同名称"
            rules={[{ required: true, message: '请输入合同名称' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="type"
            label="合同类型"
            rules={[{ required: true, message: '请选择合同类型' }]}
          >
            <Select>
              <Option value="销售合同">销售合同</Option>
              <Option value="服务合同">服务合同</Option>
              <Option value="框架合同">框架合同</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="amount"
            label="合同金额"
            rules={[{ required: true, message: '请输入合同金额' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="startDate"
            label="开始日期"
            rules={[{ required: true, message: '请选择开始日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="endDate"
            label="结束日期"
            rules={[{ required: true, message: '请选择结束日期' }]}
          >
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="草稿">
            <Select>
              <Option value="草稿">草稿</Option>
              <Option value="待审核">待审核</Option>
              <Option value="已签署">已签署</Option>
              <Option value="执行中">执行中</Option>
              <Option value="已完成">已完成</Option>
              <Option value="已终止">已终止</Option>
            </Select>
          </Form.Item>
          <Form.Item name="paymentTerms" label="付款条件">
            <Select>
              <Option value="预付款">预付款</Option>
              <Option value="货到付款">货到付款</Option>
              <Option value="分期付款">分期付款</Option>
              <Option value="月结">月结</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
          <Form.Item name="signedDate" label="签署日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="signedBy" label="签署人">
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="合同详情"
        placement="right"
        width={800}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
      >
        {selectedContract && (
          <Descriptions column={2} bordered>
            <Descriptions.Item label="合同编号">{selectedContract.contractNumber}</Descriptions.Item>
            <Descriptions.Item label="合同名称">{selectedContract.title}</Descriptions.Item>
            <Descriptions.Item label="客户">{selectedContract.customerName}</Descriptions.Item>
            <Descriptions.Item label="合同类型">{selectedContract.type}</Descriptions.Item>
            <Descriptions.Item label="合同金额">${selectedContract.amount?.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag>{selectedContract.status}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="开始日期">
              {selectedContract.startDate ? dayjs(selectedContract.startDate).format('YYYY-MM-DD') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="结束日期">
              {selectedContract.endDate ? dayjs(selectedContract.endDate).format('YYYY-MM-DD') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="签署日期">
              {selectedContract.signedDate ? dayjs(selectedContract.signedDate).format('YYYY-MM-DD') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="签署人">{selectedContract.signedBy || '-'}</Descriptions.Item>
            <Descriptions.Item label="付款条件">{selectedContract.paymentTerms || '-'}</Descriptions.Item>
            {selectedContract.notes && (
              <Descriptions.Item label="备注" span={2}>{selectedContract.notes}</Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>

      <Modal
        title="导入合同数据"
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
            <li>必填字段：合同名称、客户、合同类型、合同金额</li>
            <li>日期格式：YYYY-MM-DD</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default Contracts;

