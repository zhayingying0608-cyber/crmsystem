//产品管理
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
  Alert,
  InputNumber,
  Upload
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, WarningOutlined, DownloadOutlined, UploadOutlined, AppstoreOutlined } from '@ant-design/icons';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;

const PRODUCT_CATEGORIES = [
  '发动机系统',
  '传动系统',
  '制动系统',
  '悬挂系统',
  '电气系统',
  '滤清系统',
  '车身附件',
  '冷却系统',
  '排气系统',
];

const Products: React.FC = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [stockModalVisible, setStockModalVisible] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [stockProduct, setStockProduct] = useState<any>(null);
  const [alertProducts, setAlertProducts] = useState([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [stockForm] = Form.useForm();
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [searchText, setSearchText] = useState('');
  const [filters, setFilters] = useState({ category: '', status: '' });
  const [importVisible, setImportVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importLoading, setImportLoading] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchStockAlerts();
  }, [pagination.current, pagination.pageSize, searchText, filters]);

  const fetchStockAlerts = async () => {
    try {
      const response = await api.get('/products/stock/alert', { params: { threshold: 10 } });
      setAlertProducts(response.data.products);
    } catch (error) {
      // 忽略错误
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = {
        page: pagination.current,
        limit: pagination.pageSize,
        search: searchText,
        ...filters
      };
      const response = await api.get('/products', { params });
      setProducts(response.data.products);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取产品列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    setEditingProduct(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingProduct(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/products/${id}`);
      message.success('删除成功');
      fetchProducts();
    } catch (error: any) {
      message.error('删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingProduct) {
        await api.put(`/products/${editingProduct._id}`, values);
        message.success('更新成功');
      } else {
        await api.post('/products', values);
        message.success('创建成功');
      }
      setModalVisible(false);
      fetchProducts();
      fetchStockAlerts();
    } catch (error: any) {
      message.error(editingProduct ? '更新失败' : '创建失败');
    }
  };

  const handleAdjustStock = (record: any) => {
    setStockProduct(record);
    stockForm.setFieldsValue({ stock: record.stock });
    setStockModalVisible(true);
  };

  const handleStockSubmit = async () => {
    try {
      const values = await stockForm.validateFields();
      await api.put(`/products/${stockProduct._id}/stock`, values);
      message.success('库存调整成功');
      setStockModalVisible(false);
      fetchProducts();
      fetchStockAlerts();
    } catch (error: any) {
      message.error('库存调整失败');
    }
  };

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要删除的产品');
      return;
    }
    try {
      await api.delete('/products/batch/delete', { data: { ids: selectedRowKeys } });
      message.success(`成功删除 ${selectedRowKeys.length} 个产品`);
      setSelectedRowKeys([]);
      fetchProducts();
    } catch (error: any) {
      message.error('批量删除失败');
    }
  };

  const handleBatchUpdate = async (field: string, value: string) => {
    if (selectedRowKeys.length === 0) {
      message.warning('请选择要更新的产品');
      return;
    }
    try {
      await api.put('/products/batch/update', {
        ids: selectedRowKeys,
        updates: { [field]: value }
      });
      message.success(`成功更新 ${selectedRowKeys.length} 个产品`);
      setSelectedRowKeys([]);
      fetchProducts();
    } catch (error: any) {
      message.error('批量更新失败');
    }
  };

  const handleExport = async () => {
    try {
      const response = await api.get('/products/export', {
        params: filters,
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `产品数据_${new Date().toISOString().split('T')[0]}.xlsx`);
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
      const response = await api.get('/products/import/template', {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', '产品导入模板.xlsx');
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

      const response = await api.post('/products/import', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      message.success(response.data.message);
      setImportVisible(false);
      setImportFile(null);
      fetchProducts();
    } catch (error: any) {
      message.error(error.response?.data?.message || '导入失败');
    } finally {
      setImportLoading(false);
    }
  };

  const columns = [
    {
      title: '产品名称',
      dataIndex: 'name',
      key: 'name'
    },
    {
      title: '产品编码',
      dataIndex: 'code',
      key: 'code'
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      render: (category: string) => {
        const colors: any = {
          '发动机系统': 'blue',
          '传动系统': 'cyan',
          '制动系统': 'volcano',
          '悬挂系统': 'purple',
          '电气系统': 'gold',
          '滤清系统': 'green',
          '车身附件': 'orange',
          '冷却系统': 'geekblue',
          '排气系统': 'magenta'
        };
        return <Tag color={colors[category]}>{category}</Tag>;
      }
    },
    {
      title: '单价',
      dataIndex: 'price',
      key: 'price',
      render: (price: number) => `$${price?.toLocaleString() || 0}`
    },
    {
      title: '库存',
      dataIndex: 'stock',
      key: 'stock',
      render: (stock: number, record: any) => (
        <Space>
          <span style={{ color: stock <= 10 ? 'red' : 'inherit' }}>
            {stock || 0} {record.unit || '件'}
          </span>
          {stock <= 10 && <Tag color="red" icon={<WarningOutlined />}>低库存</Tag>}
        </Space>
      )
    },
    // {
    //   title: '销量',
    //   dataIndex: 'salesCount',
    //   key: 'salesCount'
    // },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const colors: any = {
          '在售': 'green',
          '停产': 'red',
          '开发中': 'blue'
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
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Button
            type="link"
            onClick={() => handleAdjustStock(record)}
          >
            调整库存
          </Button>
          <Popconfirm
            title="确定删除这个产品吗？"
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
        pill="Products"
        pillIcon={<AppstoreOutlined />}
        title="产品管理"
        gradientSuffix="· Catalog"
        subtitle="维护产品目录、库存阈值与销售价格。"
        accent="indigo"
      />
      {alertProducts.length > 0 && (
        <Alert
          message={`库存预警：有 ${alertProducts.length} 个产品库存低于10件`}
          type="warning"
          icon={<WarningOutlined />}
          closable
          style={{ marginBottom: 16 }}
          action={
            <Button size="small" onClick={() => {
              setFilters({ category: '', status: '在售' });
              setPagination(prev => ({ ...prev, current: 1 }));
            }}>
              查看详情
            </Button>
          }
        />
      )}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Space wrap>
          <LabeledFilterItem label="关键词：" minWidth={340}>
            <Input
              placeholder="搜索产品名称或编码"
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
          <LabeledFilterItem label="产品分类：" minWidth={230}>
            <Select
              placeholder="产品分类"
              style={{ width: 150 }}
              allowClear
              value={filters.category}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, category: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              {PRODUCT_CATEGORIES.map((category) => (
                <Option key={category} value={category}>{category}</Option>
              ))}
            </Select>
          </LabeledFilterItem>
          <LabeledFilterItem label="产品状态：" minWidth={230}>
            <Select
              placeholder="产品状态"
              style={{ width: 150 }}
              allowClear
              value={filters.status}
              onChange={(value) => {
                setFilters(prev => ({ ...prev, status: value || '' }));
                setPagination(prev => ({ ...prev, current: 1 }));
              }}
            >
              <Option value="在售">在售</Option>
              <Option value="停产">停产</Option>
              <Option value="开发中">开发中</Option>
            </Select>
          </LabeledFilterItem>
          {selectedRowKeys.length > 0 && (
            <Space>
              <Popconfirm
                title={`确定删除选中的 ${selectedRowKeys.length} 个产品吗？`}
                onConfirm={handleBatchDelete}
              >
                <Button danger>批量删除</Button>
              </Popconfirm>
              <Select
                placeholder="批量设置状态"
                style={{ width: 150 }}
                onSelect={(value) => handleBatchUpdate('status', value)}
              >
                <Option value="在售">在售</Option>
                <Option value="停产">停产</Option>
                <Option value="开发中">开发中</Option>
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
            新增产品
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={products}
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
        title={editingProduct ? '编辑产品' : '新增产品'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="产品名称" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="code" label="产品编码" rules={[{ required: true }]}>
            <Input style={{ textTransform: 'uppercase' }} />
          </Form.Item>
          <Form.Item name="category" label="产品分类">
            <Select>
              {PRODUCT_CATEGORIES.map((category) => (
                <Option key={category} value={category}>{category}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="price" label="单价" rules={[{ required: true, type: 'number' }]}>
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="cost" label="成本">
            <InputNumber min={0} step={0.01} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="stock" label="库存">
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="unit" label="单位">
            <Input placeholder="件" />
          </Form.Item>
          <Form.Item name="status" label="状态">
            <Select>
              <Option value="在售">在售</Option>
              <Option value="停产">停产</Option>
              <Option value="开发中">开发中</Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={4} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="调整库存"
        open={stockModalVisible}
        onOk={handleStockSubmit}
        onCancel={() => setStockModalVisible(false)}
      >
        <Form form={stockForm} layout="vertical">
          <Form.Item label="产品名称">
            <Input value={stockProduct?.name} disabled />
          </Form.Item>
          <Form.Item
            name="stock"
            label="库存数量"
            rules={[{ required: true, message: '请输入库存数量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="reason" label="调整原因">
            <Input.TextArea rows={3} placeholder="请输入调整原因（可选）" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="导入产品数据"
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
            <li>必填字段：产品名称、产品编码、单价</li>
            <li>产品编码不能重复，重复的编码将被跳过</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default Products;
