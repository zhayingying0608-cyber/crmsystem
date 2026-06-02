import React, { useState, useEffect } from 'react';
import { Row, Col, DatePicker, Space } from 'antd';
import {
  UserOutlined,
  RiseOutlined,
  FallOutlined,
  TeamOutlined,
  PieChartOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../../services/api';
import dayjs from 'dayjs';
import PageHeader from '../../components/PageHeader/PageHeader';
import InsightStatCard from '../../components/Surface/InsightStatCard';
import InsightPanel from '../../components/Surface/InsightPanel';

const { RangePicker } = DatePicker;

const CHART_COLORS = ['#5b8ff9', '#5ad8a6', '#f6bd16', '#ff6b6b', '#7262fd', '#6dc8ec', '#ff9845', '#f08bb4'];

const kpiConfigs = [
  { key: 'total', title: '客户总数', icon: <UserOutlined />, accent: 'violet' as const, suffix: '位' },
  { key: 'active', title: '活跃客户', icon: <RiseOutlined />, accent: 'emerald' as const, suffix: '位' },
  { key: 'potential', title: '潜在客户', icon: <TeamOutlined />, accent: 'cyan' as const, suffix: '位' },
  { key: 'lost', title: '流失客户', icon: <FallOutlined />, accent: 'rose' as const, suffix: '位' },
];

const CustomerAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>({});
  const [dateRange, setDateRange] = useState<any>([dayjs().subtract(30, 'day'), dayjs()]);

  useEffect(() => { fetchData(); }, [dateRange]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/customers', { params: { limit: 1000 } });
      const customers = response.data.customers;
      const total = customers.length;

      const byType = customers.reduce((acc: any, c: any) => {
        acc[c.customerType] = (acc[c.customerType] || 0) + 1;
        return acc;
      }, {});
      const byValue = customers.reduce((acc: any, c: any) => {
        acc[c.customerValue] = (acc[c.customerValue] || 0) + 1;
        return acc;
      }, {});
      const byIndustry = customers.reduce((acc: any, c: any) => {
        acc[c.industry] = (acc[c.industry] || 0) + 1;
        return acc;
      }, {});

      setStats({
        total,
        active: byType['活跃客户'] || 0,
        potential: byType['潜在客户'] || 0,
        lost: byType['流失客户'] || 0,
        byType: Object.entries(byType).map(([type, count]) => ({ type, count })),
        byValue: Object.entries(byValue).map(([value, count]) => ({ value, count })),
        byIndustry: Object.entries(byIndustry).map(([industry, count]) => ({ industry, count })),
      });
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  const kpiValues: Record<string, number> = {
    total: stats.total || 0,
    active: stats.active || 0,
    potential: stats.potential || 0,
    lost: stats.lost || 0,
  };

  // 客户类型柱状图
  const typeOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    grid: { top: 20, right: 20, bottom: 30, left: 60 },
    xAxis: {
      type: 'category',
      data: (stats.byType || []).map((i: any) => i.type),
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666' },
    },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } }, axisLabel: { color: '#999' } },
    series: [{
      type: 'bar',
      barWidth: '50%',
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: (params: any) => CHART_COLORS[params.dataIndex % CHART_COLORS.length],
      },
      label: { show: true, position: 'top', color: '#666' },
      data: (stats.byType || []).map((i: any) => i.count),
    }],
  };

  // 客户价值玫瑰图
  const valueOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} 位 ({d}%)', backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    color: CHART_COLORS,
    series: [{
      type: 'pie',
      radius: ['20%', '70%'],
      center: ['50%', '45%'],
      roseType: 'area',
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}: {c}', color: '#666' },
      data: (stats.byValue || []).map((i: any) => ({ value: i.count, name: i.value })),
    }],
  };

  // 行业分布横向柱状图
  const sortedIndustry = [...(stats.byIndustry || [])].sort((a: any, b: any) => a.count - b.count);
  const industryOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    grid: { top: 10, right: 40, bottom: 10, left: 110, containLabel: false },
    xAxis: { type: 'value', splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } }, axisLabel: { color: '#999' } },
    yAxis: {
      type: 'category',
      data: sortedIndustry.map((i: any) => i.industry || '未分类'),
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
      data: sortedIndustry.map((i: any) => i.count),
    }],
  };

  return (
    <div style={{ minHeight: '100%' }}>
      <PageHeader
        pill="Customer Analytics"
        pillIcon={<PieChartOutlined />}
        title="客户分析"
        gradientSuffix="· Customer"
        subtitle="客户结构、活跃度与流失风险洞察。"
        accent="violet"
        actions={
          <Space>
            <RangePicker
              value={dateRange as any}
              onChange={(d) => setDateRange(d as any)}
              allowClear
              style={{ marginRight: 0 }}
            />
          </Space>
        }
      />
      {/* KPI 卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {kpiConfigs.map((cfg) => (
          <Col xs={24} sm={12} lg={6} key={cfg.key}>
            <InsightStatCard
              accent={cfg.accent}
              label={cfg.title}
              value={(kpiValues[cfg.key] || 0).toLocaleString()}
              suffix={cfg.suffix}
              icon={cfg.icon}
            />
          </Col>
        ))}
      </Row>

      {/* 客户类型 + 客户价值 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={12}>
          <InsightPanel title="客户类型分布" loading={loading}>
            <ReactECharts option={typeOption} style={{ height: 340 }} />
          </InsightPanel>
        </Col>
        <Col xs={24} lg={12}>
          <InsightPanel title="客户价值分布" loading={loading}>
            <ReactECharts option={valueOption} style={{ height: 340 }} />
          </InsightPanel>
        </Col>
      </Row>

      {/* 行业分布 */}
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <InsightPanel title="行业分布" loading={loading}>
            <ReactECharts option={industryOption} style={{ height: 360 }} />
          </InsightPanel>
        </Col>
      </Row>
    </div>
  );
};

export default CustomerAnalytics;
