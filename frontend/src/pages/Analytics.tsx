import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Tabs, Spin, message, Table, DatePicker, Button, Space } from 'antd';
import { ReloadOutlined, BarChartOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';

const { RangePicker } = DatePicker;

const Analytics: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [summaryData, setSummaryData] = useState<any>(null);
  const [behaviorData, setBehaviorData] = useState<any>(null);
  const [forecastData, setForecastData] = useState<any>(null);
  const [segmentationData, setSegmentationData] = useState<any>(null);
  const [salesKpiData, setSalesKpiData] = useState<any>(null);
  const [followUpData, setFollowUpData] = useState<any>(null);
  const [funnelData, setFunnelData] = useState<any>(null);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  // 统一的空数据占位图渲染
  const renderChart = (hasData: boolean, option: any, height = 400) => {
    if (!hasData) {
      return (
        <div
          style={{
            height,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#999'
          }}
        >
          暂无数据
        </div>
      );
    }
    return (
      <ReactECharts
        option={option}
        style={{ height }}
        notMerge
        lazyUpdate
      />
    );
  };

  useEffect(() => {
    // 首次进入以及筛选时间变化时，默认加载分析数据
    fetchSummaryData();
    fetchBehaviorData();
  }, [dateRange]);

  const fetchSummaryData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/analytics/summary');
      setSummaryData(response.data);
      setLoading(false);
    } catch (error: any) {
      console.error('获取综合统计失败:', error);
      message.error(`获取综合统计失败: ${error.response?.status === 404 ? '接口不存在' : error.message || '未知错误'}`);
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
      console.error('获取客户行为分析失败:', error);
      if (error.response?.status !== 404) {
        message.error(`获取客户行为分析失败: ${error.message || '未知错误'}`);
      }
    }
  };

  const fetchForecastData = async () => {
    try {
      const response = await api.get('/analytics/sales-forecast');
      setForecastData(response.data);
    } catch (error: any) {
      console.error('获取销售预测失败:', error);
      if (error.response?.status !== 404) {
        message.error(`获取销售预测失败: ${error.message || '未知错误'}`);
      }
    }
  };

  const fetchSegmentationData = async () => {
    try {
      const response = await api.get('/analytics/customer-segmentation');
      setSegmentationData(response.data);
    } catch (error: any) {
      console.error('获取客户细分失败:', error);
      if (error.response?.status !== 404) {
        message.error(`获取客户细分失败: ${error.message || '未知错误'}`);
      }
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
      console.error('获取销售KPI失败:', error);
      if (error.response?.status !== 404) {
        message.error(`获取销售KPI失败: ${error.message || '未知错误'}`);
      }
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
      console.error('获取跟进统计失败:', error);
      if (error.response?.status !== 404) {
        message.error(`获取跟进统计失败: ${error.message || '未知错误'}`);
      }
    }
  };

  const fetchFunnelData = async () => {
    try {
      const response = await api.get('/analytics/sales-funnel');
      setFunnelData(response.data);
    } catch (error: any) {
      console.error('获取销售漏斗数据失败:', error);
      if (error.response?.status !== 404) {
        message.error(`获取销售漏斗数据失败: ${error.message || '未知错误'}`);
      }
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchSummaryData();
    if (behaviorData) fetchBehaviorData();
    if (forecastData) fetchForecastData();
    if (segmentationData) fetchSegmentationData();
  };

  if (loading) {
    return <Spin size="large" style={{ display: 'block', textAlign: 'center', marginTop: 100 }} />;
  }

  // 概览卡片
  const overviewCards = [
    { title: '订单数', value: summaryData?.ordersCount || 0 },
    { title: '总销售额', value: `$${(summaryData?.total?.total || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
    { title: '平均订单额', value: `$${(summaryData?.total?.avg || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
    { title: '客户数', value: summaryData?.customers || 0 },
    { title: '合同数', value: summaryData?.contracts || 0 },
    { title: '销售机会', value: summaryData?.opportunities || 0 },
    { title: '高里程车辆', value: summaryData?.highMileage || 0 },
    { title: '新车', value: summaryData?.newVehicle || 0 }
  ];

  const priceRangeOption = {
    title: { text: '价格范围分布', left: 'center' },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: summaryData?.priceRange?.map((i: any) => ({ name: i._id || '未知', value: i.count })) || []
      }
    ]
  };

  // 数据可用性判断
  const hasPriceRangeData = (summaryData?.priceRange?.length || 0) > 0;
  const hasConditionData = (summaryData?.condition?.length || 0) > 0;
  const hasManufacturerData = (summaryData?.topManufacturer?.length || 0) > 0;
  const hasFuelTypeData = (summaryData?.fuelType?.length || 0) > 0;
  const hasColorData = (summaryData?.color?.length || 0) > 0;
  const hasTopModelsData = (summaryData?.topModels?.length || 0) > 0;
  const hasYearDistributionData = (summaryData?.yearDistribution?.length || 0) > 0;

  const conditionOption = {
    title: { text: '车辆状况分布', left: 'center' },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: summaryData?.condition?.map((i: any) => ({ name: i._id || '未知', value: i.count })) || []
      }
    ]
  };

  const manufacturerOption = {
    title: { text: '制造商 Top5（按订单数）', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: summaryData?.topManufacturer?.map((i: any) => i._id) || []
    },
    yAxis: [
      { type: 'value', name: '订单数' },
      { type: 'value', name: '销售额' }
    ],
    series: [
      {
        name: '订单数',
        type: 'bar',
        data: summaryData?.topManufacturer?.map((i: any) => i.count) || []
      },
      {
        name: '销售额',
        type: 'line',
        yAxisIndex: 1,
        data: summaryData?.topManufacturer?.map((i: any) => (i.amt || 0).toFixed(0)) || []
      }
    ]
  };

  const fuelTypeOption = {
    title: { text: '燃料类型占比', left: 'center' },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: summaryData?.fuelType?.map((i: any) => ({ name: i._id || '未知', value: i.count })) || []
      }
    ]
  };

  const colorOption = {
    title: { text: '颜色分布', left: 'center' },
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    series: [
      {
        type: 'pie',
        radius: ['40%', '70%'],
        data: summaryData?.color?.map((i: any) => ({ name: i._id || '未知', value: i.count })) || []
      }
    ]
  };

  const topModelsOption = {
    title: { text: '车型 Top10（按订单数）', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: summaryData?.topModels?.map((i: any) => i.name) || [],
      axisLabel: { rotate: 45, interval: 0 }
    },
    yAxis: [
      { type: 'value', name: '订单数' },
      { type: 'value', name: '销售额' }
    ],
    series: [
      {
        name: '订单数',
        type: 'bar',
        data: summaryData?.topModels?.map((i: any) => i.count) || []
      },
      {
        name: '销售额',
        type: 'line',
        yAxisIndex: 1,
        data: summaryData?.topModels?.map((i: any) => (i.totalAmount || 0).toFixed(0)) || []
      }
    ]
  };

  const yearDistributionOption = {
    title: { text: '年份分布', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: summaryData?.yearDistribution?.map((i: any) => i._id) || []
    },
    yAxis: { type: 'value', name: '订单数' },
    series: [
      {
        name: '订单数',
        type: 'bar',
        data: summaryData?.yearDistribution?.map((i: any) => i.count) || [],
        itemStyle: {
          color: (window as any).echarts?.graphic?.LinearGradient
            ? new (window as any).echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#83bff6' },
              { offset: 0.5, color: '#188df0' },
              { offset: 1, color: '#188df0' }
            ])
            : '#188df0'
        }
      }
    ]
  };

  // 客户行为分析图表
  const hasLifecycleData = (behaviorData?.lifecycle?.length || 0) > 0;
  const hasValueAnalysisData = (behaviorData?.valueAnalysis?.length || 0) > 0;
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
  const hasFunnelData = (funnelData?.stages?.length || 0) > 0;
  const hasFollowUpTrend = (followUpData?.trend?.length || 0) > 0;
  const hasFollowUpStatus = (followUpData?.status?.length || 0) > 0;
  const hasForecastData = ((forecastData?.historical?.length || 0) + (forecastData?.forecast?.length || 0)) > 0;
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
      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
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
      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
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
      render: (amount: number) => `$${amount?.toLocaleString() || 0}`
    },
    {
      title: '平均金额',
      key: 'avgAmount',
      render: (_: any, record: any) =>
        `$${record.count > 0 ? (record.totalAmount / record.count).toFixed(2) : 0}`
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
                {renderChart(hasLifecycleData, lifecycleOption, 400)}
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                {renderChart(hasValueAnalysisData, valueAnalysisOption, 400)}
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
                        render: (val: number) => `$${val?.toLocaleString() || 0}`
                      },
                      {
                        title: '平均营收',
                        dataIndex: 'avgRevenue',
                        key: 'avgRevenue',
                        render: (val: number) => `$${val?.toFixed(2) || 0}`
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
              {renderChart(hasFunnelData, funnelOption, 500)}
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
                {renderChart(hasForecastData, forecastOption, 500)}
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
                        render: (val: number) => `$${val?.toLocaleString() || 0}`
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
                            render: (val: number) => `$${val?.toLocaleString() || 0}`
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
                {renderChart(hasFollowUpTrend, followUpTrendOption, 400)}
              </Card>
            </Col>
            <Col span={12}>
              <Card>
                {renderChart(hasFollowUpStatus, followUpStatusOption, 400)}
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
      <PageHeader
        pill="Analytics"
        pillIcon={<BarChartOutlined />}
        title="数据分析"
        gradientSuffix="· Insights"
        subtitle="客户、销售、跟进与漏斗的多维洞察。"
        accent="violet"
        actions={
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
        }
      />

      {/* 综合概览卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {overviewCards.map((item) => (
          <Col key={item.title} xs={12} sm={12} md={8} lg={6} xl={6}>
            <Card>
              <div style={{ fontSize: 12, color: '#666' }}>{item.title}</div>
              <div style={{ fontSize: 22, fontWeight: 600, marginTop: 4 }}>{item.value}</div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 新增图表：价格、状况、制造商、燃料、颜色 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12} lg={8}>
          <Card title="价格范围分布">
            {renderChart(hasPriceRangeData, priceRangeOption, 280)}
          </Card>
        </Col>
        <Col xs={24} md={12} lg={8}>
          <Card title="车辆状况分布">
            {renderChart(hasConditionData, conditionOption, 280)}
          </Card>
        </Col>
        <Col xs={24} md={24} lg={8}>
          <Card title="制造商Top5（订单数/销售额）">
            {renderChart(hasManufacturerData, manufacturerOption, 280)}
          </Card>
        </Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={12}>
          <Card title="燃料类型占比">
            {renderChart(hasFuelTypeData, fuelTypeOption, 280)}
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="颜色分布">
            {renderChart(hasColorData, colorOption, 280)}
          </Card>
        </Col>
      </Row>
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} md={24} lg={12}>
          <Card title="车型 Top10（订单数/销售额）">
            {renderChart(hasTopModelsData, topModelsOption, 350)}
          </Card>
        </Col>
        <Col xs={24} md={24} lg={12}>
          <Card title="年份分布">
            {renderChart(hasYearDistributionData, yearDistributionOption, 350)}
          </Card>
        </Col>
      </Row>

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

