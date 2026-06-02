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
  DatePicker,
  Drawer,
  Descriptions,
  Card,
  Row,
  Col,
  Statistic,
  Alert,
  Tabs,
  InputNumber
} from 'antd';
import { PlusOutlined, SearchOutlined, EyeOutlined, WarningOutlined, DownloadOutlined, BarChartOutlined, CheckSquareOutlined, DatabaseOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';
import ReactECharts from 'echarts-for-react';

const { Option } = Select;
const { RangePicker } = DatePicker;

const Inventory: React.FC = () => {
  const [inventories, setInventories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedInventory, setSelectedInventory] = useState<any>(null);
  const [lowStockAlerts, setLowStockAlerts] = useState([]);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [filters, setFilters] = useState<{ productId: string; type: string; dateRange: [string, string] | null; search: string }>({
    productId: '',
    type: '',
    dateRange: null,
    search: ''
  });
  const [batchCheckVisible, setBatchCheckVisible] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [batchCheckForm] = Form.useForm();
  const [reportData, setReportData] = useState<any>(null);
  const [lowStockThreshold, setLowStockThreshold] = useState(10);

  useEffect(() => {
    fetchInventories();
    fetchProducts();
  }, [pagination.current, pagination.pageSize, filters]);

  useEffect(() => {
    fetchLowStockAlerts();
  }, [lowStockThreshold]);

  const fetchInventories = async () => {
    setLoading(true);
    try {
      const params: any = {
        page: pagination.current,
        limit: pagination.pageSize,
        productId: filters.productId,
        type: filters.type,
        search: filters.search
      };
      if (filters.dateRange) {
        params.startDate = filters.dateRange[0];
        params.endDate = filters.dateRange[1];
      }
      const response = await api.get('/inventory', { params });
      setInventories(response.data.inventories);
      setPagination(prev => ({
        ...prev,
        total: response.data.pagination.total
      }));
    } catch (error: any) {
      message.error('获取库存记录失败');
    } finally {
      setLoading(false);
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

  const fetchLowStockAlerts = async () => {
    try {
      const response = await api.get('/inventory/alerts/low-stock', { params: { threshold: lowStockThreshold } });
      setLowStockAlerts(response.data.products);
    } catch (error) {
      // 忽略错误
    }
  };

  const handleBatchCheck = () => {
    batchCheckForm.resetFields();
    setBatchCheckVisible(true);
  };

  const handleBatchCheckSubmit = async () => {
    try {
      const values = await batchCheckForm.validateFields();
      const items = values.items.map((item: any) => ({
        productId: item.productId,
        actualStock: item.actualStock
      }));
      await api.post('/inventory/batch-check', { items });
      message.success('批量盘点完成');
      setBatchCheckVisible(false);
      fetchInventories();
      fetchProducts();
      fetchLowStockAlerts();
    } catch (error: any) {
      message.error(error.response?.data?.message || '批量盘点失败');
    }
  };

  const handleExport = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: 1,
        limit: 10000, // 导出所有数据
        productId: filters.productId,
        type: filters.type,
        search: filters.search
      };
      if (filters.dateRange) {
        params.startDate = filters.dateRange[0];
        params.endDate = filters.dateRange[1];
      }
      const response = await api.get('/inventory', { params });

      // 准备导出数据
      const exportData = response.data.inventories.map((item: any) => ({
        '产品名称': item.productId?.name || item.productName,
        '产品编码': item.productId?.code || item.productCode,
        '操作类型': item.type,
        '数量': item.quantity,
        '单位': item.unit,
        '操作前库存': item.beforeStock,
        '操作后库存': item.afterStock,
        '原因': item.reason,
        '操作人': item.operator?.name || item.operatorName,
        '操作时间': dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss'),
        '备注': item.notes || ''
      }));

      // 创建CSV内容
      if (exportData.length === 0) {
        message.warning('没有数据可导出');
        return;
      }
      const headers = Object.keys(exportData[0]);
      const csvContent = [
        headers.join(','),
        ...exportData.map((row: any) =>
          headers.map(header => `"${String(row[header] || '').replace(/"/g, '""')}"`).join(',')
        )
      ].join('\n');

      // 创建Blob并下载
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `库存记录_${dayjs().format('YYYY-MM-DD')}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      message.success('导出成功');
    } catch (error: any) {
      message.error('导出失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewReport = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: 1,
        limit: 1000
      };
      if (filters.dateRange) {
        params.startDate = filters.dateRange[0];
        params.endDate = filters.dateRange[1];
      }
      const response = await api.get('/inventory', { params });

      // 统计数据
      const inventories = response.data.inventories;
      const typeStats: any = {};
      const productStats: any = {};

      inventories.forEach((item: any) => {
        // 按类型统计
        typeStats[item.type] = (typeStats[item.type] || 0) + item.quantity;

        // 按产品统计
        const productName = item.productId?.name || item.productName;
        if (!productStats[productName]) {
          productStats[productName] = { 入库: 0, 出库: 0, 调整: 0, 盘点: 0 };
        }
        productStats[productName][item.type] = (productStats[productName][item.type] || 0) + item.quantity;
      });

      setReportData({
        typeStats,
        productStats,
        total: inventories.length
      });
      setReportVisible(true);
    } catch (error: any) {
      message.error('获取报表数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = () => {
    form.resetFields();
    setModalVisible(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      await api.post('/inventory', values);
      message.success('库存操作成功');
      setModalVisible(false);
      fetchInventories();
      fetchLowStockAlerts();
    } catch (error: any) {
      message.error(error.response?.data?.message || '库存操作失败');
    }
  };

  const handleView = async (record: any) => {
    try {
      const response = await api.get(`/inventory/${record._id}`);
      setSelectedInventory(response.data.inventory);
      setDetailVisible(true);
    } catch (error: any) {
      message.error('获取详情失败');
    }
  };


  const columns = [
    {
      title: '产品名称',
      key: 'product',
      render: (_: any, record: any) => {
        const product = record.productId;
        return product ? `${product.name} (${product.code})` : record.productName;
      }
    },
    {
      title: '操作类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: string) => {
        const colors: any = {
          '入库': 'green',
          '出库': 'red',
          '调整': 'blue',
          '盘点': 'orange'
        };
        return <Tag color={colors[type]}>{type}</Tag>;
      }
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      key: 'quantity',
      render: (quantity: number, record: any) => `${quantity} ${record.unit || '件'}`
    },
    {
      title: '库存变化',
      key: 'stockChange',
      render: (_: any, record: any) => (
        <span>
          {record.beforeStock} → <strong>{record.afterStock}</strong>
        </span>
      )
    },
    {
      title: '原因',
      dataIndex: 'reason',
      key: 'reason'
    },
    {
      title: '成本',
      key: 'cost',
      render: (_: any, record: any) => {
        if (record.totalCost) {
          return `$${record.totalCost.toFixed(2)}`;
        }
        return '-';
      }
    },
    {
      title: '操作人',
      key: 'operator',
      render: (_: any, record: any) => {
        const operator = record.operator;
        return operator ? (operator.name || operator.username) : record.operatorName;
      }
    },
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => handleView(record)}
        >
          详情
        </Button>
      )
    }
  ];

  return (
    <div>
      <PageHeader
        pill="Inventory"
        pillIcon={<DatabaseOutlined />}
        title="库存管理"
        gradientSuffix="· Stock"
        subtitle="仓库库存、出入库记录与库存预警。"
        accent="amber"
      />

      {lowStockAlerts.length > 0 && (
        <Alert
          message="库存预警"
          description={`有 ${lowStockAlerts.length} 个产品库存不足，请及时补货`}
          type="warning"
          icon={<WarningOutlined />}
          showIcon
          closable
          style={{ marginBottom: 16 }}
        />
      )}

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={6}>
            <Statistic title="总记录数" value={pagination.total} />
          </Col>
          <Col span={6}>
            <Statistic
              title="低库存产品"
              value={lowStockAlerts.length}
              valueStyle={{ color: lowStockAlerts.length > 0 ? '#cf1322' : '#3f8600' }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="预警阈值"
              value={lowStockThreshold}
              suffix="件"
            />
          </Col>
          <Col span={6}>
            <InputNumber
              min={0}
              value={lowStockThreshold}
              onChange={(value) => {
                if (value !== null) {
                  setLowStockThreshold(value);
                  setTimeout(() => fetchLowStockAlerts(), 500);
                }
              }}
              style={{ width: '100%' }}
              addonBefore="设置阈值"
            />
          </Col>
        </Row>
      </Card>

      <Space style={{ marginBottom: 16 }} wrap>
        <LabeledFilterItem label="关键词：" minWidth={310}>
          <Input
            placeholder="搜索产品名称或编码"
            prefix={<SearchOutlined />}
            style={{ width: 250 }}
            value={filters.search}
            onChange={(e) => {
              setFilters(prev => ({ ...prev, search: e.target.value }));
              setPagination(prev => ({ ...prev, current: 1 }));
            }}
            allowClear
          />
        </LabeledFilterItem>
        <LabeledFilterItem label="产品：" minWidth={280}>
          <Select
            placeholder="选择产品"
            style={{ width: 200 }}
            allowClear
            value={filters.productId}
            onChange={(value) => {
              setFilters(prev => ({ ...prev, productId: value || '' }));
              setPagination(prev => ({ ...prev, current: 1 }));
            }}
          >
            {products.map((product: any) => (
              <Option key={product._id} value={product._id}>
                {product.name} ({product.code})
              </Option>
            ))}
          </Select>
        </LabeledFilterItem>
        <LabeledFilterItem label="操作类型：" minWidth={230}>
          <Select
            placeholder="操作类型"
            style={{ width: 150 }}
            allowClear
            value={filters.type}
            onChange={(value) => {
              setFilters(prev => ({ ...prev, type: value || '' }));
              setPagination(prev => ({ ...prev, current: 1 }));
            }}
          >
            <Option value="入库">入库</Option>
            <Option value="出库">出库</Option>
            <Option value="调整">调整</Option>
            <Option value="盘点">盘点</Option>
          </Select>
        </LabeledFilterItem>
        <LabeledFilterItem label="日期范围：" minWidth={330}>
          <RangePicker
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                const startDate = dates[0].toISOString();
                const endDate = dates[1].toISOString();
                setFilters(prev => ({
                  ...prev,
                  dateRange: [startDate, endDate]
                }));
              } else {
                setFilters(prev => ({ ...prev, dateRange: null }));
              }
              setPagination(prev => ({ ...prev, current: 1 }));
            }}
          />
        </LabeledFilterItem>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          库存操作
        </Button>
        <Button icon={<CheckSquareOutlined />} onClick={handleBatchCheck}>
          批量盘点
        </Button>
        <Button icon={<BarChartOutlined />} onClick={handleViewReport}>
          报表统计
        </Button>
        <Button icon={<DownloadOutlined />} onClick={handleExport}>
          导出数据
        </Button>
      </Space>

      <Table
        columns={columns}
        dataSource={inventories}
        rowKey="_id"
        loading={loading}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
          onChange: (page, pageSize) => {
            setPagination(prev => ({ ...prev, current: page, pageSize }));
          }
        }}
      />

      <Modal
        title="库存操作"
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="productId"
            label="产品"
            rules={[{ required: true, message: '请选择产品' }]}
          >
            <Select placeholder="选择产品" showSearch optionFilterProp="children">
              {products.map((product: any) => (
                <Option key={product._id} value={product._id}>
                  {product.name} ({product.code}) - 当前库存: {product.stock}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="type"
            label="操作类型"
            rules={[{ required: true, message: '请选择操作类型' }]}
          >
            <Select placeholder="选择操作类型">
              <Option value="入库">入库</Option>
              <Option value="出库">出库</Option>
              <Option value="调整">调整</Option>
              <Option value="盘点">盘点</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="quantity"
            label="数量"
            rules={[{ required: true, message: '请输入数量' }]}
          >
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入数量" />
          </Form.Item>
          <Form.Item
            name="unitCost"
            label="单价（可选，不填则使用产品成本）"
          >
            <InputNumber min={0} style={{ width: '100%' }} placeholder="请输入单价" precision={2} />
          </Form.Item>
          <Form.Item
            name="reason"
            label="原因"
            rules={[{ required: true, message: '请选择原因' }]}
          >
            <Select placeholder="选择原因">
              <Option value="采购入库">采购入库</Option>
              <Option value="销售出库">销售出库</Option>
              <Option value="退货入库">退货入库</Option>
              <Option value="退货出库">退货出库</Option>
              <Option value="损耗">损耗</Option>
              <Option value="盘点差异">盘点差异</Option>
              <Option value="其他">其他</Option>
            </Select>
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={3} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="库存记录详情"
        placement="right"
        width={600}
        onClose={() => setDetailVisible(false)}
        open={detailVisible}
      >
        {selectedInventory && (
          <Descriptions column={1} bordered>
            <Descriptions.Item label="产品名称">
              {selectedInventory.productId?.name || selectedInventory.productName}
            </Descriptions.Item>
            <Descriptions.Item label="产品编码">
              {selectedInventory.productId?.code || selectedInventory.productCode}
            </Descriptions.Item>
            <Descriptions.Item label="操作类型">
              <Tag color={selectedInventory.type === '入库' ? 'green' : selectedInventory.type === '出库' ? 'red' : 'blue'}>
                {selectedInventory.type}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="数量">
              {selectedInventory.quantity} {selectedInventory.unit}
            </Descriptions.Item>
            <Descriptions.Item label="库存变化">
              {selectedInventory.beforeStock} → {selectedInventory.afterStock}
            </Descriptions.Item>
            <Descriptions.Item label="原因">
              {selectedInventory.reason}
            </Descriptions.Item>
            <Descriptions.Item label="操作人">
              {selectedInventory.operator?.name || selectedInventory.operatorName}
            </Descriptions.Item>
            <Descriptions.Item label="操作时间">
              {dayjs(selectedInventory.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            {selectedInventory.unitCost && (
              <Descriptions.Item label="单价">
                ${selectedInventory.unitCost.toFixed(2)}
              </Descriptions.Item>
            )}
            {selectedInventory.totalCost && (
              <Descriptions.Item label="总成本">
                ${selectedInventory.totalCost.toFixed(2)}
              </Descriptions.Item>
            )}
            {selectedInventory.notes && (
              <Descriptions.Item label="备注">
                {selectedInventory.notes}
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Drawer>

      {/* 批量盘点Modal */}
      <Modal
        title="批量盘点"
        open={batchCheckVisible}
        onOk={handleBatchCheckSubmit}
        onCancel={() => setBatchCheckVisible(false)}
        width={800}
        okText="提交盘点"
      >
        <Form form={batchCheckForm} layout="vertical">
          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map((field) => (
                  <div key={field.key} style={{ marginBottom: 16, padding: 16, border: '1px solid #d9d9d9', borderRadius: 4 }}>
                    <Row gutter={16}>
                      <Col span={10}>
                        <Form.Item
                          {...field}
                          name={[field.name, 'productId']}
                          label="产品"
                          rules={[{ required: true, message: '请选择产品' }]}
                        >
                          <Select placeholder="选择产品" showSearch optionFilterProp="children">
                            {products.map((product: any) => (
                              <Option key={product._id} value={product._id}>
                                {product.name} ({product.code}) - 当前: {product.stock}
                              </Option>
                            ))}
                          </Select>
                        </Form.Item>
                      </Col>
                      <Col span={8}>
                        <Form.Item
                          {...field}
                          name={[field.name, 'actualStock']}
                          label="实际库存"
                          rules={[{ required: true, message: '请输入实际库存' }]}
                        >
                          <InputNumber min={0} style={{ width: '100%' }} placeholder="实际库存" />
                        </Form.Item>
                      </Col>
                      <Col span={4}>
                        <Form.Item label=" " style={{ marginTop: 30 }}>
                          <Button danger onClick={() => remove(field.name)}>删除</Button>
                        </Form.Item>
                      </Col>
                    </Row>
                  </div>
                ))}
                <Form.Item>
                  <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                    添加产品
                  </Button>
                </Form.Item>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>

      {/* 报表统计Modal */}
      <Modal
        title="库存报表统计"
        open={reportVisible}
        onCancel={() => setReportVisible(false)}
        width={1000}
        footer={null}
      >
        {reportData && (
          <Tabs defaultActiveKey="1">
            <Tabs.TabPane tab="操作类型统计" key="1">
              <ReactECharts
                option={{
                  title: { text: '操作类型统计', left: 'center' },
                  tooltip: { trigger: 'item' },
                  series: [{
                    type: 'pie',
                    radius: '50%',
                    data: Object.keys(reportData.typeStats).map(type => ({
                      value: reportData.typeStats[type],
                      name: type
                    })),
                    emphasis: {
                      itemStyle: {
                        shadowBlur: 10,
                        shadowOffsetX: 0,
                        shadowColor: 'rgba(0, 0, 0, 0.5)'
                      }
                    }
                  }]
                }}
                style={{ height: '400px' }}
              />
            </Tabs.TabPane>
            <Tabs.TabPane tab="产品操作统计" key="2">
              <ReactECharts
                option={{
                  title: { text: '产品操作统计（Top 10）', left: 'center' },
                  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                  legend: { data: ['入库', '出库', '调整', '盘点'], top: 30 },
                  grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
                  xAxis: {
                    type: 'category',
                    data: Object.keys(reportData.productStats).slice(0, 10)
                  },
                  yAxis: { type: 'value' },
                  series: [
                    {
                      name: '入库',
                      type: 'bar',
                      stack: 'total',
                      data: Object.keys(reportData.productStats).slice(0, 10).map(p => reportData.productStats[p]['入库'] || 0)
                    },
                    {
                      name: '出库',
                      type: 'bar',
                      stack: 'total',
                      data: Object.keys(reportData.productStats).slice(0, 10).map(p => reportData.productStats[p]['出库'] || 0)
                    },
                    {
                      name: '调整',
                      type: 'bar',
                      stack: 'total',
                      data: Object.keys(reportData.productStats).slice(0, 10).map(p => reportData.productStats[p]['调整'] || 0)
                    },
                    {
                      name: '盘点',
                      type: 'bar',
                      stack: 'total',
                      data: Object.keys(reportData.productStats).slice(0, 10).map(p => reportData.productStats[p]['盘点'] || 0)
                    }
                  ]
                }}
                style={{ height: '400px' }}
              />
            </Tabs.TabPane>
            <Tabs.TabPane tab="统计详情" key="3">
              <Table
                dataSource={Object.keys(reportData.typeStats).map(type => ({
                  key: type,
                  type,
                  quantity: reportData.typeStats[type]
                }))}
                columns={[
                  { title: '操作类型', dataIndex: 'type', key: 'type' },
                  { title: '总数量', dataIndex: 'quantity', key: 'quantity' }
                ]}
                pagination={false}
                style={{ marginBottom: 24 }}
              />
              <Table
                dataSource={Object.keys(reportData.productStats).map((product, index) => ({
                  key: index,
                  product,
                  in: reportData.productStats[product]['入库'] || 0,
                  out: reportData.productStats[product]['出库'] || 0,
                  adjust: reportData.productStats[product]['调整'] || 0,
                  check: reportData.productStats[product]['盘点'] || 0
                }))}
                columns={[
                  { title: '产品名称', dataIndex: 'product', key: 'product' },
                  { title: '入库', dataIndex: 'in', key: 'in' },
                  { title: '出库', dataIndex: 'out', key: 'out' },
                  { title: '调整', dataIndex: 'adjust', key: 'adjust' },
                  { title: '盘点', dataIndex: 'check', key: 'check' }
                ]}
                pagination={{ pageSize: 10 }}
              />
            </Tabs.TabPane>
          </Tabs>
        )}
      </Modal>
    </div>
  );
};

export default Inventory;
