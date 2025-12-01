import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Input,
  Space,
  Modal,
  Form,
  Select,
  DatePicker,
  Tag,
  message,
  Popconfirm,
  Drawer,
  Descriptions,
  Upload
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';

const { Option } = Select;
const { RangePicker } = DatePicker;

const Orders: React.FC = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState<{ status: string; customerId: string; dateRange: [string, string] | null }>({ status: '', customerId: '', dateRange: null });
  const [importVisible, setImportVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    fetchOrders();
    fetchCustomers();
    fetchProducts();
  }, [pagination.current, pagination.pageSize, filters]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params: any = {
        page: pagination.current,
        limit: pagination.pageSize,
        ...filters
      };
      if (filters.dateRange) {
        params.startDate = filters.dateRange[0];
        params.endDate = filters.dateRange[1];
      }
      const response = await api.get('/orders', { params });
      setOrders(response.data.orders);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取订单列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomers = async () => {
    try {
      const response = await api.get('/customers', { params: { limit: 1000 } });
      setCustomers(response.data.customers);
    } catch (error) {
      // 忽略错误
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/products', { params: { limit: 1000 } });
      setProducts(response.data.products);
    } catch (error) {
      // 忽略错误
    }
  };

  const handleAdd = () => {
    setEditingOrder(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingOrder(record);
    form.setFieldsValue({
      ...record,
      deliveryDate: record.deliveryDate ? dayjs(record.deliveryDate) : null,
      products: record.products.map((p: any) => ({
        productId: p.productId?._id || p.productId,
        quantity: p.quantity
      }))
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/orders/${id}`);
      message.success('删除成功');
      fetchOrders();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleViewDetail = async (record: any) => {
    try {
      const response = await api.get(`/orders/${record._id}`);
      setSelectedOrder(response.data.order);
      setDetailVisible(true);
    } catch (error: any) {
      message.error('获取订单详情失败');
    }
  };

  const handleBatchUpdateStatus = async (status: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要更新的订单');
      return;
    }
    try {
      await api.put('/orders/batch/update-status', {
        ids: selectedRowKeys,
        status
      });
      message.success(`成功更新 ${selectedRowKeys.length} 个订单状态`);
      setSelectedRowKeys([]);
      fetchOrders();
    } catch (error: any) {
      message.error('批量更新失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的订单');
      return;
    }
    try {
      await api.delete('/orders/batch/delete', { data: { ids: selectedRowKeys } });
      message.success(`成功删除 ${selectedRowKeys.length} 个订单`);
      setSelectedRowKeys([]);
      fetchOrders();
    } catch (error: any) {
      message.error('批量删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const submitData = {
        ...values,
        deliveryDate: values.deliveryDate ? values.deliveryDate.toISOString() : null
      };
      if (editingOrder) {
        await api.put(`/orders/${editingOrder._id}`, submitData);
        message.success('更新成功');
      } else {
        await api.post('/orders', submitData);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchOrders();
    } catch (error: any) {
      message.error(editingOrder ? '更新失败' : '创建失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/orders/export', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `订单数据_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      const response = await api.get('/orders/import/template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '订单导入模板.xlsx');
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
      
      const response = await api.post('/orders/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      message.success(response.data.message);
      setImportVisible(false);
      setImportFile(null);
      fetchOrders();
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败');
    } finally {
      setImportLoading(false);
    }
  };

  const columns = [
    {
      title: '订单号',
      dataIndex: 'orderNumber',
      key: 'orderNumber'
    },
    {
      title: '客户',
      key: 'customer',
      render: (_: any, record: any) => {
        const customer = record.customerId;
        return customer ? `${customer.name} (${customer.company})` : record.customerName;
      }
    },
    {
      title: '产品数量',
      key: 'productCount',
      render: (_: any, record: any) => record.products?.length || 0
    },
    {
      title: '订单金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount: number) => `¥${amount?.toLocaleString() || 0}`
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
            title="确定删除这个订单吗？"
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
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Space wrap>
          <Select
            placeholder="订单状态"
            style={{ width: 150 }}
            allowClear
            value={filters.status}
            onChange={(value) => {
              setFilters(prev => ({ ...prev, status: value || '' }));
              setPagination(prev => ({ ...prev, current: 1 }));
            }}
          >
            <Option value="待确认">待确认</Option>
            <Option value="生产中">生产中</Option>
            <Option value="已发货">已发货</Option>
            <Option value="已完成">已完成</Option>
            <Option value="已取消">已取消</Option>
          </Select>
          <RangePicker
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                setFilters(prev => ({
                  ...prev,
                  dateRange: [dates[0].toISOString(), dates[1].toISOString()]
                }));
              } else {
                setFilters(prev => ({
                  ...prev,
                  dateRange: null
                }));
              }
              setPagination(prev => ({ ...prev, current: 1 }));
            }}
          />
          {selectedRowKeys.length > 0 && (
            <Space>
              <Select
                placeholder="批量设置状态"
                style={{ width: 150 }}
                onSelect={handleBatchUpdateStatus}
              >
                <Option value="待确认">待确认</Option>
                <Option value="生产中">生产中</Option>
                <Option value="已发货">已发货</Option>
                <Option value="已完成">已完成</Option>
                <Option value="已取消">已取消</Option>
              </Select>
              <Popconfirm
                title={`确定删除选中的 ${selectedRowKeys.length} 个订单吗？`}
                onConfirm={handleBatchDelete}
              >
                <Button danger>批量删除</Button>
              </Popconfirm>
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
            新增订单
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={orders}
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
        title={editingOrder ? '编辑订单' : '新增订单'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={800}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="customerId" label="客户" rules={[{ required: true }]}>
            <Select placeholder="选择客户">
              {customers.map((customer: any) => (
                <Option key={customer._id} value={customer._id}>
                  {customer.name} - {customer.company}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="products" label="产品" rules={[{ required: true }]}>
            <Form.List name="products">
              {(fields, { add, remove }) => (
                <>
                  {fields.map((field, index) => (
                    <Space key={field.key} style={{ display: 'flex', marginBottom: 8 }} align="baseline">
                      <Form.Item
                        {...field}
                        name={[field.name, 'productId']}
                        rules={[{ required: true, message: '请选择产品' }]}
                      >
                        <Select placeholder="选择产品" style={{ width: 200 }}>
                          {products.map((product: any) => (
                            <Option key={product._id} value={product._id}>
                              {product.name} (¥{product.price})
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>
                      <Form.Item
                        {...field}
                        name={[field.name, 'quantity']}
                        rules={[{ required: true, message: '请输入数量' }]}
                      >
                        <Input type="number" placeholder="数量" style={{ width: 100 }} min={1} />
                      </Form.Item>
                      <Button onClick={() => remove(field.name)}>删除</Button>
                    </Space>
                  ))}
                  <Button type="dashed" onClick={() => add()} block>
                    添加产品
                  </Button>
                </>
              )}
            </Form.List>
          </Form.Item>
          <Form.Item name="deliveryDate" label="交货日期">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="paymentMethod" label="付款方式">
            <Select>
              <Option value="现金">现金</Option>
              <Option value="银行转账">银行转账</Option>
              <Option value="信用证">信用证</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="订单详情"
        placement="right"
        width={800}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
      >
        {selectedOrder && (
          <>
            <Descriptions column={2} bordered style={{ marginBottom: 24 }}>
              <Descriptions.Item label="订单号">{selectedOrder.orderNumber}</Descriptions.Item>
              <Descriptions.Item label="订单状态">
                <Tag color={
                  selectedOrder.status === '已完成' ? 'green' :
                  selectedOrder.status === '已取消' ? 'red' :
                  selectedOrder.status === '生产中' ? 'blue' : 'orange'
                }>
                  {selectedOrder.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="客户">
                {selectedOrder.customerId?.name || selectedOrder.customerName} 
                {selectedOrder.customerId?.company && ` (${selectedOrder.customerId.company})`}
              </Descriptions.Item>
              <Descriptions.Item label="订单金额">
                ¥{selectedOrder.totalAmount?.toLocaleString() || 0}
              </Descriptions.Item>
              <Descriptions.Item label="订单日期">
                {dayjs(selectedOrder.orderDate).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="交货日期">
                {selectedOrder.deliveryDate ? dayjs(selectedOrder.deliveryDate).format('YYYY-MM-DD') : '未设置'}
              </Descriptions.Item>
              <Descriptions.Item label="付款方式">{selectedOrder.paymentMethod || '未设置'}</Descriptions.Item>
              <Descriptions.Item label="付款状态">
                <Tag color={
                  selectedOrder.paymentStatus === '已付款' ? 'green' :
                  selectedOrder.paymentStatus === '部分付款' ? 'orange' : 'red'
                }>
                  {selectedOrder.paymentStatus || '未付款'}
                </Tag>
              </Descriptions.Item>
              {selectedOrder.notes && (
                <Descriptions.Item label="备注" span={2}>{selectedOrder.notes}</Descriptions.Item>
              )}
            </Descriptions>
            <h3>产品清单</h3>
            <Table
              dataSource={selectedOrder.products || []}
              rowKey={(_, index) => `product-${index}`}
              columns={[
                { title: '产品名称', dataIndex: 'productName', key: 'productName' },
                { title: '数量', dataIndex: 'quantity', key: 'quantity' },
                { 
                  title: '单价', 
                  dataIndex: 'unitPrice', 
                  key: 'unitPrice',
                  render: (price: number) => `¥${price?.toLocaleString() || 0}`
                },
                { 
                  title: '小计', 
                  dataIndex: 'subtotal', 
                  key: 'subtotal',
                  render: (subtotal: number) => `¥${subtotal?.toLocaleString() || 0}`
                }
              ]}
              pagination={false}
              size="small"
            />
          </>
        )}
      </Drawer>

      <Modal
        title="导入订单数据"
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
            <li>必填字段：客户、订单日期、产品</li>
            <li>产品信息需要以JSON格式或逗号分隔</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default Orders;

