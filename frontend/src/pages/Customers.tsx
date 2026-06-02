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
  Drawer,
  Descriptions,
  Tabs,
  Upload
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, EyeOutlined, DownloadOutlined, UploadOutlined, TeamOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import StandardFormModal from '../components/Forms/StandardFormModal';
import { Tooltip } from 'antd';

const { Option } = Select;

const Customers: React.FC = () => {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ customerType: '', customerValue: '' });
  const [importVisible, setImportVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    fetchCustomers();
  }, [pagination.current, pagination.pageSize, searchText, filters]);

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchText,
        ...filters
      };
      const response = await api.get('/customers', { params });
      setCustomers(response.data.customers);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取客户列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingCustomer(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingCustomer(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/customers/${id}`);
      message.success('删除成功');
      fetchCustomers();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingCustomer) {
        await api.put(`/customers/${editingCustomer._id}`, values);
        message.success('更新成功');
      } else {
        await api.post('/customers', values);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchCustomers();
    } catch (error: any) {
      message.error(editingCustomer ? '更新失败' : '创建失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/customers/export', {
        params: filters,
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `客户数据_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      const response = await api.get('/customers/import/template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '客户导入模板.xlsx');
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

      const response = await api.post('/customers/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      message.success(response.data.message);
      setImportVisible(false);
      setImportFile(null);
      fetchCustomers();
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败');
    } finally {
      setImportLoading(false);
    }
  };

  const handleViewDetail = async (record: any) => {
    setSelectedCustomer(record);
    setDetailVisible(true);
    try {
      const response = await api.get(`/customers/${record._id}`);
      setSelectedCustomer(response.data.customer);
      const ordersResponse = await api.get(`/customers/${record._id}/orders`);
      setCustomerOrders(ordersResponse.data.orders);
    } catch (error: any) {
      message.error('获取客户详情失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的客户');
      return;
    }
    try {
      await api.delete('/customers/batch/delete', { data: { ids: selectedRowKeys } });
      message.success(`成功删除 ${selectedRowKeys.length} 个客户`);
      setSelectedRowKeys([]);
      fetchCustomers();
    } catch (error: any) {
      message.error('批量删除失败');
    }
  };

  const handleBatchUpdate = async (field: string, value: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要更新的客户');
      return;
    }
    try {
      await api.put('/customers/batch/update', {
        ids: selectedRowKeys,
        updates: { [field]: value }
      });
      message.success(`成功更新 ${selectedRowKeys.length} 个客户`);
      setSelectedRowKeys([]);
      fetchCustomers();
    } catch (error: any) {
      message.error('批量更新失败');
    }
  };

  const columns = [
    {
      title: '客户姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120
    },
    {
      title: '公司名称',
      dataIndex: 'company',
      key: 'company',
      width: 260,
      render: (company: string) => (
        <Tooltip title={company}>
          <div
            style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {company}
          </div>
        </Tooltip>
      )
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 240,
      render: (email: string) => (
        <Tooltip title={email}>
          <div
            style={{
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {email}
          </div>
        </Tooltip>
      )
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 140
    },
    {
      title: '客户类型',
      dataIndex: 'customerType',
      key: 'customerType',
      render: (type: string) => {
        const colors: any = {
          '潜在客户': 'blue',
          '新客户': 'green',
          '活跃客户': 'cyan',
          '休眠客户': 'orange',
          '流失客户': 'red'
        };
        return <Tag color={colors[type]}>{type}</Tag>;
      }
    },
    {
      title: '客户价值',
      dataIndex: 'customerValue',
      key: 'customerValue',
      render: (value: string) => {
        const colors: any = {
          '高价值': 'red',
          '中价值': 'orange',
          '低价值': 'default'
        };
        return <Tag color={colors[value]}>{value}</Tag>;
      }
    },
    {
      title: '总订单数',
      dataIndex: 'totalOrders',
      key: 'totalOrders',
      width: 110
    },
    {
      title: '总金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      width: 140,
      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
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
            title="确定删除这个客户吗？"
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
        pill="Customers"
        pillIcon={<TeamOutlined />}
        title="客户管理"
        gradientSuffix="· Customer"
        subtitle="集中维护客户档案、跟进、价值分级与全生命周期数据。"
        accent="violet"
      />
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Space wrap>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ whiteSpace: 'nowrap' }}>关键词：</span>
            <Input
              placeholder="搜索客户姓名、公司或邮箱"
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
            <span style={{ whiteSpace: 'nowrap' }}>客户类型：</span>
            <Select
              placeholder="客户类型"
              style={{ width: 150 }}
              allowClear
              value={filters.customerType}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, customerType: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="潜在客户">潜在客户</Option>
              <Option value="新客户">新客户</Option>
              <Option value="活跃客户">活跃客户</Option>
              <Option value="休眠客户">休眠客户</Option>
              <Option value="流失客户">流失客户</Option>
            </Select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ whiteSpace: 'nowrap' }}>客户价值：</span>
            <Select
              placeholder="客户价值"
              style={{ width: 150 }}
              allowClear
              value={filters.customerValue}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, customerValue: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="高价值">高价值</Option>
              <Option value="中价值">中价值</Option>
              <Option value="低价值">低价值</Option>
            </Select>
          </div>
          {selectedRowKeys.length > 0 && (
            <Space>
              <Popconfirm
                title={`确定删除选中的 ${selectedRowKeys.length} 个客户吗？`}
                onConfirm={handleBatchDelete}
              >
                <Button danger>批量删除</Button>
              </Popconfirm>
              <Select
                placeholder="批量设置类型"
                style={{ width: 150 }}
                onSelect={(value) => handleBatchUpdate('customerType', value)}
              >
                <Option value="潜在客户">潜在客户</Option>
                <Option value="新客户">新客户</Option>
                <Option value="活跃客户">活跃客户</Option>
                <Option value="休眠客户">休眠客户</Option>
                <Option value="流失客户">流失客户</Option>
              </Select>
              <Select
                placeholder="批量设置价值"
                style={{ width: 150 }}
                onSelect={(value) => handleBatchUpdate('customerValue', value)}
              >
                <Option value="高价值">高价值</Option>
                <Option value="中价值">中价值</Option>
                <Option value="低价值">低价值</Option>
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
            新增客户
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={customers}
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

      <StandardFormModal
        title={editingCustomer ? '编辑客户' : '新增客户'}
        subtitle="统一使用分组明确、垂直布局的客户资料表单。"
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="客户姓名" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="company" label="公司名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="email" label="邮箱" rules={[{ required: true, type: 'email' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="phone" label="电话" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="industry" label="行业">
            <Select>
              <Option value="汽车制造">汽车制造</Option>
              <Option value="新能源汽车">新能源汽车</Option>
              <Option value="汽车零部件">汽车零部件</Option>
              <Option value="汽车维修">汽车维修</Option>
              <Option value="汽车销售">汽车销售</Option>
              <Option value="汽车改装">汽车改装</Option>
            </Select>
          </Form.Item>
          <Form.Item name="customerType" label="客户类型">
            <Select>
              <Option value="潜在客户">潜在客户</Option>
              <Option value="新客户">新客户</Option>
              <Option value="活跃客户">活跃客户</Option>
              <Option value="休眠客户">休眠客户</Option>
              <Option value="流失客户">流失客户</Option>
            </Select>
          </Form.Item>
          <Form.Item name="customerValue" label="客户价值">
            <Select>
              <Option value="高价值">高价值</Option>
              <Option value="中价值">中价值</Option>
              <Option value="低价值">低价值</Option>
            </Select>
          </Form.Item>
          <Form.Item name="tags" label="标签">
            <Select mode="tags" placeholder="输入标签后按回车">
              {editingCustomer?.tags?.map((tag: string) => (
                <Option key={tag} value={tag}>{tag}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </StandardFormModal>

      <Drawer
        title="客户详情"
        placement="right"
        width={800}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
      >
        {selectedCustomer && (
          <Tabs defaultActiveKey="info" items={[
            {
              key: 'info',
              label: '基本信息',
              children: (
                <Descriptions column={2} bordered>
                  <Descriptions.Item label="客户姓名">{selectedCustomer.name}</Descriptions.Item>
                  <Descriptions.Item label="公司名称">{selectedCustomer.company}</Descriptions.Item>
                  <Descriptions.Item label="邮箱">{selectedCustomer.email}</Descriptions.Item>
                  <Descriptions.Item label="电话">{selectedCustomer.phone}</Descriptions.Item>
                  <Descriptions.Item label="行业">{selectedCustomer.industry}</Descriptions.Item>
                  <Descriptions.Item label="客户类型">
                    <Tag color={selectedCustomer.customerType === '活跃客户' ? 'green' : 'blue'}>
                      {selectedCustomer.customerType}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="客户价值">
                    <Tag color={selectedCustomer.customerValue === '高价值' ? 'red' : 'orange'}>
                      {selectedCustomer.customerValue}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="总订单数">{selectedCustomer.totalOrders || 0}</Descriptions.Item>
                  <Descriptions.Item label="总金额">${selectedCustomer.totalAmount?.toLocaleString() || 0}</Descriptions.Item>
                  <Descriptions.Item label="最后订单日期">
                    {selectedCustomer.lastOrderDate ? dayjs(selectedCustomer.lastOrderDate).format('YYYY-MM-DD') : '无'}
                  </Descriptions.Item>
                  <Descriptions.Item label="创建时间">
                    {dayjs(selectedCustomer.createdAt).format('YYYY-MM-DD HH:mm:ss')}
                  </Descriptions.Item>
                  {selectedCustomer.tags && selectedCustomer.tags.length > 0 && (
                    <Descriptions.Item label="标签" span={2}>
                      {selectedCustomer.tags.map((tag: string) => (
                        <Tag key={tag} color="blue">{tag}</Tag>
                      ))}
                    </Descriptions.Item>
                  )}
                  {selectedCustomer.notes && (
                    <Descriptions.Item label="备注" span={2}>{selectedCustomer.notes}</Descriptions.Item>
                  )}
                </Descriptions>
              )
            },
            {
              key: 'orders',
              label: `订单历史 (${customerOrders.length})`,
              children: (
                <Table
                  dataSource={customerOrders}
                  rowKey="_id"
                  columns={[
                    { title: '订单号', dataIndex: 'orderNumber', key: 'orderNumber' },
                    {
                      title: '订单金额',
                      dataIndex: 'totalAmount',
                      key: 'totalAmount',
                      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
                    },
                    {
                      title: '状态',
                      dataIndex: 'status',
                      key: 'status',
                      render: (status: string) => {
                        const colors: any = {
                          '待确认': 'orange',
                          '生产中': 'blue',
                          '已发货': 'cyan',
                          '已完成': 'green',
                          '已取消': 'red'
                        };
                        return <Tag color={colors[status]}>{status}</Tag>;
                      }
                    },
                    {
                      title: '订单日期',
                      dataIndex: 'orderDate',
                      key: 'orderDate',
                      render: (date: string) => dayjs(date).format('YYYY-MM-DD')
                    }
                  ]}
                  pagination={false}
                  size="small"
                />
              )
            }
          ]} />
        )}
      </Drawer>

      <Modal
        title="导入客户数据"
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
              return false; // 阻止自动上传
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
            <li>必填字段：姓名、公司、邮箱、电话</li>
            <li>邮箱不能重复，重复的邮箱将被跳过</li>
            <li>标签字段可用逗号分隔多个标签</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default Customers;
