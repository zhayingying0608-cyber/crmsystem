import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Tabs, Spin, message, Table, DatePicker, Button, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import api from '../services/api';

const { RangePicker } = DatePicker;

const Analytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [behaviorData, setBehaviorData] = useState<any>(null);
  const [forecastData, setForecastData] = useState<any>(null);
  const [segmentationData, setSegmentationData] = useState<any>(null);
  const [salesKpiData, setSalesKpiData] = useState<any>(null);
  const [followUpData, setFollowUpData] = useState<any>(null);
  const [funnelData, setFunnelData] = useState<any>(null);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  useEffect(() => {
    // 首次进入以及筛选时间变化时，默认加载仪表盘和客户行为分析数据
    fetchDashboardData();
    fetchBehaviorData();
  }, [dateRange]);

  const fetchDashboardData = async () => {
    try {
      const params: any = {};
      if (dateRange) {
        params.startDate = dateRange[0].toISOString();
        params.endDate = dateRange[1].toISOString();
      }
      const response = await api.get('/analytics/dashboard', { params });
      setDashboardData(response.data);
    } catch (error: any) {
      message.error('获取仪表盘数据失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchBehaviorData = async () => {
    try {
      const params: any = {};
      if (dateRange) {
        params.startDate = dateRange[0].toISOString();
        params.endDate = dateRange[1].toISOString();
      }
      const response = await api.get('/analytics/customer-behavior', { params });
      setBehaviorData(response.data);
    } catch (error: any) {
      message.error('获取客户行为分析失败');
    }
  };

  const fetchForecastData = async () => {
    try {
      const response = await api.get('/analytics/sales-forecast');
      setForecastData(response.data);
    } catch (error: any) {
      message.error('获取销售预测失败');
    }
  };

  const fetchSegmentationData = async () => {
    try {
      const response = await api.get('/analytics/customer-segmentation');
      setSegmentationData(response.data);
    } catch (error: any) {
      message.error('获取客户细分失败');
    }
  };

  const fetchSalesKpiData = async () => {
    try {
      const params: any = {};
      if (dateRange) {
        params.startDate = dateRange[0].toISOString();
        params.endDate = dateRange[1].toISOString();
      }
      const response = await api.get('/analytics/sales-kpi', { params });
      setSalesKpiData(response.data);
    } catch (error: any) {
      message.error('获取销售KPI失败');
    }
  };

  const fetchFollowUpData = async () => {
    try {
      const params: any = {};
      if (dateRange) {
        params.startDate = dateRange[0].toISOString();
        params.endDate = dateRange[1].toISOString();
      }
      const response = await api.get('/analytics/follow-up-stats', { params });
      setFollowUpData(response.data);
    } catch (error: any) {
      message.error('获取跟进统计失败');
    }
  };

  const fetchFunnelData = async () => {
    try {
      const response = await api.get('/analytics/sales-funnel');
      setFunnelData(response.data);
    } catch (error: any) {
      message.error('获取销售漏斗数据失败');
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchDashboardData();
    if (behaviorData) fetchBehaviorData();
    if (forecastData) fetchForecastData();
    if (segmentationData) fetchSegmentationData();
  };

  if (loading) {
    return <Spin size="large" style={{ display: 'block', textAlign: 'center', marginTop: 100 }} />;
  }

  // 客户行为分析图表
  const lifecycleOption = {
    title: { text: '客户生命周期分析', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: behaviorData?.lifecycle?.map((item: any) => item._id) || [] },
    yAxis: [
      { type: 'value', name: '客户数' },
      { type: 'value', name: '平均订单数/金额' }
    ],
    series: [
      {
        name: '客户数',
        type: 'bar',
        data: behaviorData?.lifecycle?.map((item: any) => item.count) || []
      },
      {
        name: '平均订单数',
        type: 'line',
        yAxisIndex: 1,
        data: behaviorData?.lifecycle?.map((item: any) => item.avgOrders?.toFixed(2)) || []
      },
      {
        name: '平均金额',
        type: 'line',
        yAxisIndex: 1,
        data: behaviorData?.lifecycle?.map((item: any) => item.avgAmount?.toFixed(2)) || []
      }
    ]
  };

  const valueAnalysisOption = {
    title: { text: '客户价值分析', left: 'center' },
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      avoidLabelOverlap: false,
      itemStyle: {
        borderRadius: 10,
        borderColor: '#fff',
        borderWidth: 2
      },
      label: {
        show: true,
        formatter: '{b}: {c} ({d}%)'
      },
      data: behaviorData?.valueAnalysis?.map((item: any) => ({
        value: item.count,
        name: item._id
      })) || []
    }]
  };

  // 销售漏斗图
  const funnelOption = {
    title: { text: '销售漏斗分析', left: 'center' },
    tooltip: { trigger: 'item', formatter: '{b}: {c}' },
    series: [
      {
        type: 'funnel',
        left: '10%',
        top: 60,
        bottom: 20,
        width: '80%',
        min: 0,
        max: Math.max(
          ...(funnelData?.stages?.map((item: any) => item.totalExpectedAmount || item.count) || [0])
        ),
        sort: 'descending',
        label: {
          show: true,
          formatter: '{b}: {c}'
        },
        data:
          funnelData?.stages?.map((item: any) => ({
            name: item.stage,
            value: item.totalExpectedAmount || item.count
          })) || []
      }
    ]
  };

  // 跟进趋势图
  const followUpTrendOption = {
    title: { text: '跟进任务趋势', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data:
        followUpData?.trend?.map(
          (item: any) =>
            `${item._id.year}-${String(item._id.month).padStart(2, '0')}-${String(
              item._id.day
            ).padStart(2, '0')}`
        ) || []
    },
    yAxis: { type: 'value', name: '跟进数量' },
    series: [
      {
        name: '跟进数量',
        type: 'line',
        smooth: true,
        data: followUpData?.trend?.map((item: any) => item.total) || []
      }
    ]
  };

  // 跟进状态分布
  const followUpStatusOption = {
    title: { text: '跟进任务状态分布', left: 'center' },
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'pie',
        radius: '60%',
        data:
          followUpData?.status?.map((item: any) => ({
            value: item.count,
            name: item._id
          })) || []
      }
    ]
  };

  // 销售KPI表格列
  const salesKpiOrderColumns = [
    {
      title: '客户/维度',
      dataIndex: '_id',
      key: '_id'
    },
    {
      title: '订单数',
      dataIndex: 'orderCount',
      key: 'orderCount'
    },
    {
      title: '销售额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount: number) => `¥${amount?.toLocaleString() || 0}`
    }
  ];

  const salesKpiOppColumns = [
    {
      title: '负责人',
      dataIndex: '_id',
      key: '_id'
    },
    {
      title: '机会数量',
      dataIndex: 'opportunityCount',
      key: 'opportunityCount'
    },
    {
      title: '预计金额',
      dataIndex: 'totalExpectedAmount',
      key: 'totalExpectedAmount',
      render: (amount: number) => `¥${amount?.toLocaleString() || 0}`
    }
  ];

  // 销售预测图表
  const forecastOption = {
    title: { text: '销售预测分析', left: 'center' },
    tooltip: { trigger: 'axis' },
    legend: { data: ['历史销售额', '预测销售额'], top: 30 },
    xAxis: {
      type: 'category',
      data: [
        ...(forecastData?.historical?.map((item: any) => 
          `${item._id.year}-${String(item._id.month).padStart(2, '0')}`
        ) || []),
        ...(forecastData?.forecast?.map((item: any) => `预测${item.month}月`) || [])
      ]
    },
    yAxis: { type: 'value', name: '销售额(元)' },
    series: [
      {
        name: '历史销售额',
        type: 'line',
        data: [
          ...(forecastData?.historical?.map((item: any) => item.amount) || []),
          ...(new Array(forecastData?.forecast?.length || 0).fill(null))
        ],
        markLine: {
          data: [{ xAxis: forecastData?.historical?.length || 0 }]
        }
      },
      {
        name: '预测销售额',
        type: 'line',
        data: [
          ...(new Array(forecastData?.historical?.length || 0).fill(null)),
          ...(forecastData?.forecast?.map((item: any) => item.predictedAmount) || [])
        ],
        lineStyle: { type: 'dashed' },
        itemStyle: { color: '#ff4d4f' }
      }
    ]
  };

  // 客户细分表格列
  const segmentationColumns = [
    {
      title: '客户细分',
      dataIndex: 'segment',
      key: 'segment'
    },
    {
      title: '客户数量',
      dataIndex: 'count',
      key: 'count'
    },
    {
      title: '总金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (amount: number) => `¥${amount?.toLocaleString() || 0}`
    },
    {
      title: '平均金额',
      key: 'avgAmount',
      render: (_: any, record: any) => 
        `¥${record.count > 0 ? (record.totalAmount / record.count).toFixed(2) : 0}`
    }
  ];

  const tabItems = [
    {
      key: 'behavior',
      label: '客户行为分析',
      children: (
        <>
          <Row gutter={16}>
            <Col span={12}>
              <Card>
                <ReactECharts 
                  option={lifecycleOption} 
                  style={{ height: 400 }}
                  notMerge={true}
                  lazyUpdate={true}
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <ReactECharts 
                  option={valueAnalysisOption} 
                  style={{ height: 400 }}
                  notMerge={true}
                  lazyUpdate={true}
                />
              </Card>
            </Col>
          </Row>
          {behaviorData && (
            <Row gutter={16} style={{ marginTop: 16 }}>
              <Col span={24}>
                <Card title="客户价值详细分析">
                  <Table
                    dataSource={behaviorData.valueAnalysis}
                    columns={[
                      { title: '客户价值', dataIndex: '_id', key: '_id' },
                      { title: '客户数', dataIndex: 'count', key: 'count' },
                      { 
                        title: '总营收', 
                        dataIndex: 'totalRevenue', 
                        key: 'totalRevenue',
                        render: (val: number) => `¥${val?.toLocaleString() || 0}`
                      },
                      { 
                        title: '平均营收', 
                        dataIndex: 'avgRevenue', 
                        key: 'avgRevenue',
                        render: (val: number) => `¥${val?.toFixed(2) || 0}`
                      }
                    ]}
                    rowKey="_id"
                    pagination={false}
                  />
                </Card>
              </Col>
            </Row>
          )}
        </>
      )
    },
    {
      key: 'funnel',
      label: '销售漏斗',
      children: (
        <Row gutter={16}>
          <Col span={24}>
            <Card>
              <ReactECharts
                option={funnelOption}
                style={{ height: 500 }}
                notMerge={true}
                lazyUpdate={true}
              />
            </Card>
          </Col>
        </Row>
      )
    },
    {
      key: 'forecast',
      label: '销售预测',
      children: (
        <>
          <Row gutter={16}>
            <Col span={24}>
              <Card>
                <ReactECharts 
                  option={forecastOption} 
                  style={{ height: 500 }}
                  notMerge={true}
                  lazyUpdate={true}
                />
              </Card>
            </Col>
          </Row>
          {forecastData?.forecast && forecastData.forecast.length > 0 && (
            <Row gutter={16} style={{ marginTop: 16 }}>
              <Col span={24}>
                <Card title="未来3个月销售预测">
                  <Table
                    dataSource={forecastData.forecast.map((item: any, index: number) => ({
                      key: index,
                      month: `未来第${item.month}个月`,
                      predictedAmount: item.predictedAmount,
                      growthRate: `${item.growthRate?.toFixed(2)}%`
                    }))}
                    columns={[
                      { title: '预测月份', dataIndex: 'month', key: 'month' },
                      { 
                        title: '预测销售额', 
                        dataIndex: 'predictedAmount', 
                        key: 'predictedAmount',
                        render: (val: number) => `¥${val?.toLocaleString() || 0}`
                      },
                      { 
                        title: '增长率', 
                        dataIndex: 'growthRate', 
                        key: 'growthRate'
                      }
                    ]}
                    pagination={false}
                  />
                </Card>
              </Col>
            </Row>
          )}
        </>
      )
    },
    {
      key: 'segmentation',
      label: '客户细分',
      children: (
        <>
          <Row gutter={16}>
            <Col span={24}>
              <Card title="RFM客户细分分析">
                <Table
                  dataSource={segmentationData?.segments || []}
                  columns={segmentationColumns}
                  rowKey="segment"
                  pagination={false}
                />
              </Card>
            </Col>
          </Row>
          {segmentationData?.details && (
            <Row gutter={16} style={{ marginTop: 16 }}>
              {Object.keys(segmentationData.details).map((segment) => {
                const customers = segmentationData.details[segment];
                if (customers.length === 0) return null;
                return (
                  <Col span={12} key={segment} style={{ marginBottom: 16 }}>
                    <Card title={segment} size="small">
                      <Table
                        dataSource={customers}
                        columns={[
                          { title: '客户姓名', dataIndex: 'name', key: 'name' },
                          { title: '公司', dataIndex: 'company', key: 'company' },
                          { title: '订单数', dataIndex: 'totalOrders', key: 'totalOrders' },
                          { 
                            title: '总金额', 
                            dataIndex: 'totalAmount', 
                            key: 'totalAmount',
                            render: (val: number) => `¥${val?.toLocaleString() || 0}`
                          },
                          { 
                            title: '距上次购买', 
                            dataIndex: 'daysSinceLastOrder', 
                            key: 'daysSinceLastOrder',
                            render: (days: number) => `${days} 天`
                          }
                        ]}
                        rowKey="name"
                        size="small"
                        pagination={{ pageSize: 5 }}
                      />
                    </Card>
                  </Col>
                );
              })}
            </Row>
          )}
        </>
      )
    },
    {
      key: 'kpi',
      label: '销售KPI',
      children: (
        <>
          <Row gutter={16}>
            <Col span={12}>
              <Card title="订单维度 KPI（按客户）">
                <Table
                  dataSource={salesKpiData?.orders || []}
                  columns={salesKpiOrderColumns}
                  rowKey="_id"
                  pagination={false}
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card title="机会维度 KPI（按负责人）">
                <Table
                  dataSource={salesKpiData?.opportunities || []}
                  columns={salesKpiOppColumns}
                  rowKey="_id"
                  pagination={false}
                />
              </Card>
            </Col>
          </Row>
        </>
      )
    },
    {
      key: 'followup',
      label: '跟进统计',
      children: (
        <>
          <Row gutter={16}>
            <Col span={12}>
              <Card>
                <ReactECharts
                  option={followUpTrendOption}
                  style={{ height: 400 }}
                  notMerge={true}
                  lazyUpdate={true}
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                <ReactECharts
                  option={followUpStatusOption}
                  style={{ height: 400 }}
                  notMerge={true}
                  lazyUpdate={true}
                />
              </Card>
            </Col>
          </Row>
          {followUpData?.owners && (
            <Row gutter={16} style={{ marginTop: 16 }}>
              <Col span={24}>
                <Card title="按负责人统计跟进数量">
                  <Table
                    dataSource={followUpData.owners}
                    columns={[
                      { title: '负责人', dataIndex: '_id', key: '_id' },
                      { title: '跟进数量', dataIndex: 'count', key: 'count' }
                    ]}
                    rowKey="_id"
                    pagination={false}
                  />
                </Card>
              </Col>
            </Row>
          )}
        </>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 style={{ margin: 0 }}>数据分析</h1>
        <Space>
          <RangePicker
            onChange={(dates) => {
              if (dates) {
                setDateRange([dates[0]!, dates[1]!]);
              } else {
                setDateRange(null);
              }
            }}
            value={dateRange}
            allowClear
          />
          <Button icon={<ReloadOutlined />} onClick={handleRefresh}>
            刷新
          </Button>
        </Space>
      </div>

      <Tabs 
        defaultActiveKey="behavior" 
        items={tabItems}
        onChange={(key) => {
          if (key === 'behavior' && !behaviorData) fetchBehaviorData();
          if (key === 'forecast' && !forecastData) fetchForecastData();
          if (key === 'segmentation' && !segmentationData) fetchSegmentationData();
          if (key === 'kpi' && !salesKpiData) fetchSalesKpiData();
          if (key === 'followup' && !followUpData) fetchFollowUpData();
          if (key === 'funnel' && !funnelData) fetchFunnelData();
        }}
      />
    </div>
  );
};

export default Analytics;

