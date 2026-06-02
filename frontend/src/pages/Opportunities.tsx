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
  Progress,
  Upload
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined, DownloadOutlined, UploadOutlined, FunnelPlotOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import EllipsisTextCell from '../components/Tables/EllipsisTextCell';

const { Option } = Select;

const Opportunities: React.FC = () => {
  const [opportunities, setOpportunities] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState<any>(null);
  const [selectedOpportunity, setSelectedOpportunity] = useState<any>(null);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ stage: '', assignedTo: '' });
  const [importVisible, setImportVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    fetchOpportunities();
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

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchText,
        ...filters
      };
      const response = await api.get('/opportunities', { params });
      setOpportunities(response.data.opportunities);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取销售机会列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingOpportunity(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingOpportunity(record);
    form.setFieldsValue({
      ...record,
      expectedCloseDate: record.expectedCloseDate ? dayjs(record.expectedCloseDate) : null,
      nextStepDate: record.nextStepDate ? dayjs(record.nextStepDate) : null
    });
    setModalVisible(true);
  };

  const handleView = async (record: any) => {
    try {
      const response = await api.get(`/opportunities/${record._id}`);
      setSelectedOpportunity(response.data);
      setDetailVisible(true);
    } catch (error: any) {
      message.error('获取销售机会详情失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/opportunities/${id}`);
      message.success('删除成功');
      fetchOpportunities();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const submitData = {
        ...values,
        expectedCloseDate: values.expectedCloseDate ? values.expectedCloseDate.toISOString() : null,
        nextStepDate: values.nextStepDate ? values.nextStepDate.toISOString() : null
      };
      if (editingOpportunity) {
        await api.put(`/opportunities/${editingOpportunity._id}`, submitData);
        message.success('更新成功');
      } else {
        await api.post('/opportunities', submitData);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchOpportunities();
    } catch (error: any) {
      message.error(editingOpportunity ? '更新失败' : '创建失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的销售机会');
      return;
    }
    try {
      await api.delete('/opportunities/batch/delete', { data: { ids: selectedRowKeys } });
      message.success(`成功删除 ${selectedRowKeys.length} 个销售机会`);
      setSelectedRowKeys([]);
      fetchOpportunities();
    } catch (error: any) {
      message.error('批量删除失败');
    }
  };

  const handleBatchUpdate = async (field: string, value: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要更新的销售机会');
      return;
    }
    try {
      if (field === 'stage') {
        await api.put('/opportunities/batch/update-stage', {
          ids: selectedRowKeys,
          stage: value
        });
      }
      message.success(`成功更新 ${selectedRowKeys.length} 个销售机会`);
      setSelectedRowKeys([]);
      fetchOpportunities();
    } catch (error: any) {
      message.error('批量更新失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/opportunities/export', {
        params: filters,
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `销售机会数据_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      const response = await api.get('/opportunities/import/template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '销售机会导入模板.xlsx');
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

      const response = await api.post('/opportunities/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      message.success(response.data.message);
      setImportVisible(false);
      setImportFile(null);
      fetchOpportunities();
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败');
    } finally {
      setImportLoading(false);
    }
  };

  const getStageColor = (stage: string) => {
    const colors: any = {
      '初步接触': 'default',
      '需求分析': 'blue',
      '方案报价': 'orange',
      '商务谈判': 'purple',
      '合同签署': 'cyan',
      '已成交': 'green',
      '已丢失': 'red'
    };
    return colors[stage] || 'default';
  };

  const columns = [
    {
      title: '机会编号',
      dataIndex: 'opportunityNumber',
      key: 'opportunityNumber'
    },
    {
      title: '机会名称',
      dataIndex: 'title',
      key: 'title',
      width: 240,
      render: (title: string) => <EllipsisTextCell text={title} fontWeight={600} />
    },
    {
      title: '客户',
      dataIndex: 'customerName',
      key: 'customerName',
      width: 220,
      render: (customerName: string) => <EllipsisTextCell text={customerName} />
    },
    {
      title: '预期金额',
      dataIndex: 'expectedAmount',
      key: 'expectedAmount',
      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
    },
    {
      title: '阶段',
      dataIndex: 'stage',
      key: 'stage',
      render: (stage: string) => <Tag color={getStageColor(stage)}>{stage}</Tag>
    },
    {
      title: '成交概率',
      dataIndex: 'probability',
      key: 'probability',
      render: (probability: number) => (
        <Progress percent={probability} size="small" />
      )
    },
    {
      title: '预期成交日期',
      dataIndex: 'expectedCloseDate',
      key: 'expectedCloseDate',
      render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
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
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除这个销售机会吗？"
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
        pill="Opportunities"
        pillIcon={<FunnelPlotOutlined />}
        title="商机管理"
        gradientSuffix="· Pipeline"
        subtitle="销售漏斗各阶段商机维护与赢单概率跟踪。"
        accent="rose"
      />
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Space wrap>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ whiteSpace: 'nowrap' }}>关键词：</span>
            <Input
              placeholder="搜索机会编号、名称或客户"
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
            <span style={{ whiteSpace: 'nowrap' }}>销售阶段：</span>
            <Select
              placeholder="销售阶段"
              style={{ width: 150 }}
              allowClear
              value={filters.stage}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, stage: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="初步接触">初步接触</Option>
              <Option value="需求分析">需求分析</Option>
              <Option value="方案报价">方案报价</Option>
              <Option value="商务谈判">商务谈判</Option>
              <Option value="合同签署">合同签署</Option>
              <Option value="已成交">已成交</Option>
              <Option value="已丢失">已丢失</Option>
            </Select>
          </div>
          {selectedRowKeys.length > 0 && (
            <Space>
              <Popconfirm
                title={`确定删除选中的 ${selectedRowKeys.length} 个销售机会吗？`}
                onConfirm={handleBatchDelete}
              >
                <Button danger>批量删除</Button>
              </Popconfirm>
              <Select
                placeholder="批量设置阶段"
                style={{ width: 150 }}
                onSelect={(value) => handleBatchUpdate('stage', value)}
              >
                <Option value="需求分析">需求分析</Option>
                <Option value="方案报价">方案报价</Option>
                <Option value="商务谈判">商务谈判</Option>
                <Option value="合同签署">合同签署</Option>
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
            新增销售机会
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={opportunities}
        rowKey="_id"
        loading={loading}
        rowSelection={rowSelection}
        tableLayout="fixed"
        pagination={{
          ...pagination,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`
        }}
        scroll={{ x: 1400 }}
        onChange={(pagination) => {
          setPagination(prev => ({
            ...prev,
            current: pagination.current || 1,
            pageSize: pagination.pageSize || 10
          }));
        }}
      />

      <Modal
        title={editingOpportunity ? '编辑销售机会' : '新增销售机会'}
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
            label="机会名称"
            rules={[{ required: true, message: '请输入机会名称' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={4} />
          </Form.Item>
          <Form.Item
            name="expectedAmount"
            label="预期金额"
            rules={[{ required: true, message: '请输入预期金额' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="probability"
            label="成交概率 (%)"
            rules={[{ required: true, message: '请输入成交概率' }]}
            initialValue={50}
          >
            <InputNumber min={0} max={100} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="stage"
            label="销售阶段"
            rules={[{ required: true, message: '请选择销售阶段' }]}
            initialValue="初步接触"
          >
            <Select>
              <Option value="初步接触">初步接触</Option>
              <Option value="需求分析">需求分析</Option>
              <Option value="方案报价">方案报价</Option>
              <Option value="商务谈判">商务谈判</Option>
              <Option value="合同签署">合同签署</Option>
              <Option value="已成交">已成交</Option>
              <Option value="已丢失">已丢失</Option>
            </Select>
          </Form.Item>
          <Form.Item name="expectedCloseDate" label="预期成交日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="source" label="来源" initialValue="其他">
            <Select>
              <Option value="电话咨询">电话咨询</Option>
              <Option value="网络推广">网络推广</Option>
              <Option value="客户推荐">客户推荐</Option>
              <Option value="展会">展会</Option>
              <Option value="合作伙伴">合作伙伴</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
          <Form.Item name="nextStep" label="下一步行动">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="nextStepDate" label="下一步行动日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="销售机会详情"
        placement="right"
        width={800}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
      >
        {selectedOpportunity && (
          <Descriptions column={2} bordered>
            <Descriptions.Item label="机会编号">{selectedOpportunity.opportunityNumber}</Descriptions.Item>
            <Descriptions.Item label="机会名称">{selectedOpportunity.title}</Descriptions.Item>
            <Descriptions.Item label="客户">{selectedOpportunity.customerName}</Descriptions.Item>
            <Descriptions.Item label="预期金额">${selectedOpportunity.expectedAmount?.toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="销售阶段">
              <Tag color={getStageColor(selectedOpportunity.stage)}>{selectedOpportunity.stage}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="成交概率">
              <Progress percent={selectedOpportunity.probability} />
            </Descriptions.Item>
            <Descriptions.Item label="预期成交日期">
              {selectedOpportunity.expectedCloseDate ? dayjs(selectedOpportunity.expectedCloseDate).format('YYYY-MM-DD') : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="来源">{selectedOpportunity.source || '-'}</Descriptions.Item>
            <Descriptions.Item label="负责人">{selectedOpportunity.assignedToName || '-'}</Descriptions.Item>
            <Descriptions.Item label="下一步行动">{selectedOpportunity.nextStep || '-'}</Descriptions.Item>
            <Descriptions.Item label="下一步行动日期">
              {selectedOpportunity.nextStepDate ? dayjs(selectedOpportunity.nextStepDate).format('YYYY-MM-DD') : '-'}
            </Descriptions.Item>
            {selectedOpportunity.description && (
              <Descriptions.Item label="描述" span={2}>{selectedOpportunity.description}</Descriptions.Item>
            )}
            {selectedOpportunity.notes && (
              <Descriptions.Item label="备注" span={2}>{selectedOpportunity.notes}</Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>

      <Modal
        title="导入销售机会数据"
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
            <li>必填字段：机会名称、客户、预期金额、销售阶段</li>
            <li>成交概率范围：0-100</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default Opportunities;
