import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Spin, message, Tag, Progress } from 'antd';
import {
  UserOutlined,
  ShoppingCartOutlined,
  DollarOutlined,
  RiseOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined,
  CrownFilled,
  TrophyFilled,
  FireFilled,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../services/api';
import { shadcnPalette, accents, chartPalette } from '../theme/shadcnTheme';

// 每张 KPI 卡片对应一个 accent 色 —— 形成一致而不单调的色彩节奏
const kpiConfigs = [
  {
    key: 'totalCustomers',
    title: '总客户数',
    icon: <UserOutlined />,
    suffix: '位',
    accent: accents.violet,
  },
  {
    key: 'totalOrders',
    title: '总订单数',
    icon: <ShoppingCartOutlined />,
    suffix: '笔',
    accent: accents.blue,
  },
  {
    key: 'totalRevenue',
    title: '总销售额',
    icon: <DollarOutlined />,
    suffix: '元',
    isMoney: true,
    accent: accents.emerald,
  },
  {
    key: 'avgOrder',
    title: '平均订单额',
    icon: <RiseOutlined />,
    suffix: '元',
    isMoney: true,
    accent: accents.amber,
  },
];

// 与图表统一的 accent 配色
const COLORS = {
  primary: accents.violet.base,
  success: accents.emerald.base,
  warning: accents.amber.base,
  danger: accents.rose.base,
  purple: accents.violet.base,
  cyan: accents.cyan.base,
  orange: '#f97316',
  pink: '#ec4899',
  chartBg: shadcnPalette.muted,
};

const CHART_COLORS = chartPalette;

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get('/analytics/dashboard');
      setData(response.data);
    } catch (error: any) {
      message.error('获取数据失败');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          justifyContent: 'center',
          alignItems: 'center',
          height: '60vh',
        }}
      >
        <Spin size="large" />
        <span style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>
          加载仪表盘数据...
        </span>
      </div>
    );
  }

  // ============ 数据处理 ============
  const overview = data?.overview || {};
  const avgOrderAmount = overview.totalOrders > 0
    ? overview.totalRevenue / overview.totalOrders
    : 0;

  const customerGrowth = data?.trends?.customerGrowth || [];
  const yearsCount = customerGrowth.length;
  const totalNewCustomers = customerGrowth.reduce((sum: number, item: any) => sum + (item.count || 0), 0);
  const avgYearlyNew = yearsCount ? totalNewCustomers / yearsCount : 0;
  const lastYear = customerGrowth[yearsCount - 1];
  const prevYear = customerGrowth[yearsCount - 2];
  const yearGrowthRate = prevYear && prevYear.count > 0
    ? ((lastYear.count - prevYear.count) / prevYear.count) * 100
    : 0;

  const kpiValues: Record<string, number> = {
    totalCustomers: overview.totalCustomers || 0,
    totalOrders: overview.totalOrders || 0,
    totalRevenue: overview.totalRevenue || 0,
    avgOrder: avgOrderAmount,
  };

  // ============ 图表配置 ============

  // 1. 销售趋势 - 柱线混合图（美化版）
  const salesTrendOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
      axisPointer: { type: 'shadow' },
    },
    legend: { top: 8, right: 20, textStyle: { color: '#666' } },
    grid: { top: 50, right: 60, bottom: 30, left: 60 },
    xAxis: {
      type: 'category',
      data: data?.trends?.salesTrend?.map((item: any) =>
        `${item._id.year}-${String(item._id.month).padStart(2, '0')}`
      ) || [],
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#999' },
    },
    yAxis: [
      {
        type: 'value',
        name: '订单数',
        nameTextStyle: { color: '#999' },
        splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
        axisLabel: { color: '#999' },
      },
      {
        type: 'value',
        name: '金额(元)',
        nameTextStyle: { color: '#999' },
        splitLine: { show: false },
        axisLabel: { color: '#999', formatter: (v: number) => v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v },
      },
    ],
    series: [
      {
        name: '订单数',
        type: 'bar',
        barWidth: '40%',
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: '#5b8ff9' },
              { offset: 1, color: '#85b8ff' },
            ],
          },
        },
        data: data?.trends?.salesTrend?.map((item: any) => item.count) || [],
      },
      {
        name: '销售额',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 3, color: COLORS.warning },
        itemStyle: { color: COLORS.warning, borderWidth: 2, borderColor: '#fff' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(246,189,22,0.25)' },
              { offset: 1, color: 'rgba(246,189,22,0.02)' },
            ],
          },
        },
        data: data?.trends?.salesTrend?.map((item: any) => item.amount) || [],
      },
    ],
  };

  // 2. 订单状态分布 - 环形图
  const orderStatusData = data?.distributions?.orderStatus || [];
  const orderStatusOption = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} 笔 ({d}%)',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
    },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    color: CHART_COLORS,
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: true,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}\n{d}%', color: '#666' },
      emphasis: {
        label: { show: true, fontSize: 14, fontWeight: 'bold' },
        itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.15)' },
      },
      data: orderStatusData.map((item: any) => ({
        value: item.count,
        name: item._id,
      })),
    }],
  };

  // 3. 客户类型分布 - 南丁格尔玫瑰图
  const customerTypeOption = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c} 位 ({d}%)',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
    },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    color: CHART_COLORS,
    series: [{
      type: 'pie',
      radius: ['20%', '70%'],
      center: ['50%', '45%'],
      roseType: 'area',
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}: {c}', color: '#666' },
      data: data?.distributions?.customerType?.map((item: any) => ({
        value: item.count,
        name: item._id,
      })) || [],
    }],
  };

  // 4. 行业分布 - 横向柱状图
  const industryData = data?.distributions?.industry || [];
  const sortedIndustry = [...industryData].sort((a: any, b: any) => a.count - b.count);
  const industryOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
    },
    grid: { top: 10, right: 40, bottom: 10, left: 100, containLabel: false },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
      axisLabel: { color: '#999' },
    },
    yAxis: {
      type: 'category',
      data: sortedIndustry.map((item: any) => item._id || '未分类'),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#666' },
    },
    series: [{
      type: 'bar',
      barWidth: '60%',
      itemStyle: {
        borderRadius: [0, 4, 4, 0],
        color: (params: any) => CHART_COLORS[params.dataIndex % CHART_COLORS.length],
      },
      label: { show: true, position: 'right', color: '#666', formatter: '{c} 家' },
      data: sortedIndustry.map((item: any) => item.count),
    }],
  };

  // 5. 客户增长趋势 - 面积图
  const customerGrowthOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
    },
    grid: { top: 20, right: 20, bottom: 30, left: 50 },
    xAxis: {
      type: 'category',
      data: customerGrowth.map((item: any) => `${item._id.year}年`),
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#999' },
      boundaryGap: false,
    },
    yAxis: {
      type: 'value',
      name: '新增客户数',
      nameTextStyle: { color: '#999' },
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
      axisLabel: { color: '#999' },
    },
    series: [{
      name: '新增客户',
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 10,
      lineStyle: { width: 3, color: COLORS.purple },
      itemStyle: { color: COLORS.purple, borderWidth: 3, borderColor: '#fff' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(114,98,253,0.3)' },
            { offset: 1, color: 'rgba(114,98,253,0.02)' },
          ],
        },
      },
      data: customerGrowth.map((item: any) => item.count),
    }],
  };

  // ============ 排行榜数据处理 ============
  const topCustomers = data?.topLists?.customers || [];
  const topProducts = data?.topLists?.products || [];
  const maxCustomerAmount = topCustomers.length > 0 ? topCustomers[0]?.totalAmount || 1 : 1;
  const maxProductSales = topProducts.length > 0 ? topProducts[0]?.salesCount || 1 : 1;

  const getRankIcon = (index: number) => {
    if (index === 0) return <CrownFilled style={{ color: '#faad14', fontSize: 18 }} />;
    if (index === 1) return <TrophyFilled style={{ color: '#bfbfbf', fontSize: 16 }} />;
    if (index === 2) return <FireFilled style={{ color: '#d48265', fontSize: 16 }} />;
    return <span style={{ display: 'inline-block', width: 20, height: 20, lineHeight: '20px', textAlign: 'center', borderRadius: '50%', background: '#f0f0f0', color: '#999', fontSize: 12 }}>{index + 1}</span>;
  };

  // ============ 渲染 ============
  return (
    <div data-testid="dashboard-root" style={{ minHeight: '100%' }}>
      {/* 页面标题：accent pill + 渐变副标题 */}
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '3px 10px',
            borderRadius: 999,
            background: accents.violet.soft,
            color: accents.violet.deep,
            border: `1px solid ${accents.violet.ring}`,
            fontSize: 11.5,
            fontWeight: 600,
            marginBottom: 8,
          }}
        >
          <RiseOutlined />
          Overview
        </div>
        <h2
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: shadcnPalette.foreground,
            margin: 0,
            letterSpacing: '-0.02em',
          }}
        >
          仪表盘
          <span style={{ marginLeft: 8 }} className="text-gradient-violet">
            · Dashboard
          </span>
        </h2>
        <div
          style={{
            color: shadcnPalette.mutedForeground,
            fontSize: 13,
            marginTop: 4,
          }}
        >
          关键业务指标与趋势一览
        </div>
      </div>

      {/* KPI 卡片：每张使用一个 accent 色 + 顶部彩条 + 角落光晕 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {kpiConfigs.map((cfg) => {
          const val = kpiValues[cfg.key];
          const displayVal = cfg.isMoney
            ? val >= 10000 ? `${(val / 10000).toFixed(2)}万` : val.toFixed(2)
            : val.toLocaleString();
          return (
            <Col xs={24} sm={12} lg={6} key={cfg.key}>
              <Card
                data-testid={`kpi-card-${cfg.key}`}
                hoverable
                variant="outlined"
                style={{
                  background: shadcnPalette.background,
                  borderColor: shadcnPalette.border,
                  borderRadius: 12,
                  cursor: 'default',
                  position: 'relative',
                  overflow: 'hidden',
                }}
                styles={{ body: { padding: 20 } }}
              >
                {/* 顶部 accent 条 */}
                <div
                  aria-hidden
                  data-testid={`kpi-stripe-${cfg.key}`}
                  style={{
                    position: 'absolute',
                    inset: '0 0 auto 0',
                    height: 3,
                    background: cfg.accent.gradient,
                  }}
                />
                {/* 右下角同色光晕 */}
                <div
                  aria-hidden
                  style={{
                    position: 'absolute',
                    right: -50,
                    bottom: -50,
                    width: 140,
                    height: 140,
                    borderRadius: '50%',
                    background: cfg.accent.base,
                    opacity: 0.08,
                    filter: 'blur(8px)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 14,
                    marginTop: 4,
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      color: shadcnPalette.mutedForeground,
                      fontSize: 13,
                      fontWeight: 500,
                    }}
                  >
                    {cfg.title}
                  </div>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: cfg.accent.soft,
                      color: cfg.accent.deep,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 17,
                      border: `1px solid ${cfg.accent.ring}`,
                    }}
                  >
                    {cfg.icon}
                  </div>
                </div>
                <div
                  style={{
                    color: shadcnPalette.foreground,
                    fontSize: 28,
                    fontWeight: 700,
                    lineHeight: 1.2,
                    letterSpacing: '-0.02em',
                    position: 'relative',
                  }}
                >
                  {displayVal}
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 400,
                      marginLeft: 6,
                      color: shadcnPalette.mutedForeground,
                    }}
                  >
                    {cfg.suffix}
                  </span>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* 销售趋势 + 订单状态 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={14}>
          <Card
            title="销售趋势"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
          >
            <ReactECharts option={salesTrendOption} style={{ height: 360 }} />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card
            title="订单状态分布"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
          >
            <ReactECharts option={orderStatusOption} style={{ height: 360 }} />
          </Card>
        </Col>
      </Row>

      {/* 客户类型 + 行业分布 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={12}>
          <Card
            title="客户类型分布"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
          >
            <ReactECharts option={customerTypeOption} style={{ height: 360 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="行业分布"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
          >
            <ReactECharts option={industryOption} style={{ height: 360 }} />
          </Card>
        </Col>
      </Row>

      {/* 客户增长趋势 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={24}>
          <Card
            title="客户增长趋势"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
            extra={
              yearsCount > 1 && (
                <Tag
                  color={yearGrowthRate >= 0 ? 'green' : 'red'}
                  icon={yearGrowthRate >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                  style={{ fontSize: 13, padding: '2px 10px' }}
                >
                  同比 {yearGrowthRate.toFixed(1)}%
                </Tag>
              )
            }
          >
            <Row gutter={24}>
              <Col xs={24} md={16}>
                <ReactECharts option={customerGrowthOption} style={{ height: 300 }} />
              </Col>
              <Col xs={24} md={8}>
                <div style={{
                  display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', gap: 14, padding: '20px 0',
                }}>
                  {[
                    { label: '累计新增客户', value: totalNewCustomers, suffix: '位', accent: accents.violet },
                    { label: '年均新增', value: avgYearlyNew.toFixed(1), suffix: '位/年', accent: accents.indigo },
                    { label: '最近一年新增', value: lastYear?.count || 0, suffix: '位', accent: accents.emerald },
                  ].map((s) => (
                    <div
                      key={s.label}
                      style={{
                        background: s.accent.soft,
                        border: `1px solid ${s.accent.ring}`,
                        borderRadius: 10,
                        padding: '14px 18px',
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        aria-hidden
                        style={{
                          position: 'absolute',
                          left: 0, top: 0, bottom: 0,
                          width: 3,
                          background: s.accent.base,
                        }}
                      />
                      <div style={{ color: s.accent.deep, fontSize: 12.5, marginBottom: 4, fontWeight: 500 }}>
                        {s.label}
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 700, color: shadcnPalette.foreground, letterSpacing: '-0.02em' }}>
                        {s.value}{' '}
                        <span style={{ fontSize: 12.5, fontWeight: 400, color: shadcnPalette.mutedForeground }}>
                          {s.suffix}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>

      {/* TOP 排行榜 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="高价值客户 TOP10"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
          >
            <div style={{ maxHeight: 460, overflowY: 'auto' }}>
              {topCustomers.map((customer: any, index: number) => (
                <div
                  key={index}
                  style={{
                    padding: '12px 0',
                    borderBottom: index < topCustomers.length - 1 ? '1px solid #f5f5f5' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ width: 28, flexShrink: 0, textAlign: 'center' }}>{getRankIcon(index)}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {customer.name}
                        <span style={{ fontWeight: 400, color: '#bbb', fontSize: 12, marginLeft: 8 }}>{customer.company}</span>
                      </span>
                      <span style={{ fontWeight: 700, color: COLORS.primary, flexShrink: 0, marginLeft: 8 }}>
                        {"\uFFE5"}{customer.totalAmount?.toLocaleString()}
                      </span>
                    </div>
                    <Progress
                      percent={Math.round((customer.totalAmount / maxCustomerAmount) * 100)}
                      showInfo={false}
                      strokeColor={index < 3 ? COLORS.warning : COLORS.primary}
                      trailColor="#f0f0f0"
                      size="small"
                    />
                    <div style={{ color: '#bbb', fontSize: 12, marginTop: 2 }}>{customer.totalOrders} 笔订单</div>
                  </div>
                </div>
              ))}
              {topCustomers.length === 0 && <div style={{ textAlign: 'center', color: '#ccc', padding: 40 }}>暂无数据</div>}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="热门产品 TOP10"
            variant="outlined"
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
          >
            <div style={{ maxHeight: 460, overflowY: 'auto' }}>
              {topProducts.map((product: any, index: number) => (
                <div
                  key={index}
                  style={{
                    padding: '12px 0',
                    borderBottom: index < topProducts.length - 1 ? '1px solid #f5f5f5' : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <div style={{ width: 28, flexShrink: 0, textAlign: 'center' }}>{getRankIcon(index)}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ fontWeight: 600, color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {product.name}
                        <span style={{ fontWeight: 400, color: '#bbb', fontSize: 12, marginLeft: 8 }}>{product.code}</span>
                      </span>
                      <span style={{ fontWeight: 700, color: COLORS.success, flexShrink: 0, marginLeft: 8 }}>
                        销量 {product.salesCount || 0}
                      </span>
                    </div>
                    <Progress
                      percent={Math.round(((product.salesCount || 0) / maxProductSales) * 100)}
                      showInfo={false}
                      strokeColor={index < 3 ? COLORS.orange : COLORS.success}
                      trailColor="#f0f0f0"
                      size="small"
                    />
                    <div style={{ color: '#bbb', fontSize: 12, marginTop: 2 }}>{"\uFFE5"}{product.price?.toLocaleString()} / 件</div>
                  </div>
                </div>
              ))}
              {topProducts.length === 0 && <div style={{ textAlign: 'center', color: '#ccc', padding: 40 }}>暂无数据</div>}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
