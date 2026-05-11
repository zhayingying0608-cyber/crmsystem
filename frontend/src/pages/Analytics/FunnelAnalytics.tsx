import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Spin } from 'antd';
import {
  BulbOutlined,
  ShoppingCartOutlined,
  FileTextOutlined,
  DollarOutlined,
  FunnelPlotOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader/PageHeader';

const stageConfigs = [
  { key: 0, icon: <BulbOutlined />, gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { key: 1, icon: <ShoppingCartOutlined />, gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { key: 2, icon: <FileTextOutlined />, gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { key: 3, icon: <DollarOutlined />, gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
];

const FUNNEL_COLORS = ['#5b8ff9', '#6dc8ec', '#5ad8a6', '#f6bd16'];

const FunnelAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [funnelData, setFunnelData] = useState<any[]>([]);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [opportunities, orders, contracts, payments] = await Promise.all([
        api.get('/opportunities', { params: { limit: 1000 } }),
        api.get('/orders', { params: { limit: 1000 } }),
        api.get('/contracts', { params: { limit: 1000 } }),
        api.get('/payments', { params: { limit: 1000 } }),
      ]);
      setFunnelData([
        { stage: '销售机会', count: opportunities.data.pagination.total },
        { stage: '订单', count: orders.data.pagination.total },
        { stage: '合同', count: contracts.data.pagination.total },
        { stage: '回款', count: payments.data.pagination.total },
      ]);
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  const calculateConversion = (index: number): number => {
    if (index === 0 || !funnelData[index] || !funnelData[index - 1] || funnelData[index - 1].count === 0) return 0;
    return parseFloat(((funnelData[index].count / funnelData[index - 1].count) * 100).toFixed(1));
  };

  // ECharts 漏斗图
  const funnelOption = {
    tooltip: {
      trigger: 'item',
      formatter: '{b}: {c}',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
    },
    color: FUNNEL_COLORS,
    series: [{
      type: 'funnel',
      left: '15%',
      right: '15%',
      top: 20,
      bottom: 20,
      width: '70%',
      min: 0,
      max: funnelData[0]?.count || 100,
      minSize: '20%',
      maxSize: '100%',
      sort: 'descending',
      gap: 4,
      label: {
        show: true,
        position: 'inside',
        formatter: '{b}\n{c}',
        fontSize: 14,
        color: '#fff',
        fontWeight: 'bold',
      },
      labelLine: { show: false },
      itemStyle: {
        borderColor: '#fff',
        borderWidth: 2,
        borderRadius: 4,
      },
      emphasis: {
        label: { fontSize: 16 },
        itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.15)' },
      },
      data: funnelData.map((item) => ({ value: item.count, name: item.stage })),
    }],
  };

  // 转化率柱状图
  const conversionData = funnelData.slice(1).map((item, i) => ({
    name: `${funnelData[i].stage} \u2192 ${item.stage}`,
    value: calculateConversion(i + 1),
  }));
  const conversionOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    grid: { top: 20, right: 30, bottom: 30, left: 150, containLabel: false },
    xAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%', color: '#999' }, splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } } },
    yAxis: {
      type: 'category',
      data: conversionData.map(d => d.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#666', fontSize: 13 },
    },
    series: [{
      type: 'bar',
      barWidth: '50%',
      itemStyle: {
        borderRadius: [0, 6, 6, 0],
        color: (params: any) => {
          const val = params.data;
          if (val >= 70) return '#5ad8a6';
          if (val >= 40) return '#f6bd16';
          return '#ff6b6b';
        },
      },
      label: { show: true, position: 'right', formatter: '{c}%', color: '#666', fontWeight: 'bold' },
      data: conversionData.map(d => d.value),
    }],
  };

  return (
    <div style={{ minHeight: '100%' }}>
      <PageHeader
        pill="Funnel Analytics"
        pillIcon={<FunnelPlotOutlined />}
        title="销售漏斗分析"
        gradientSuffix="· Funnel"
        subtitle="商机各阶段转化率与漏斗形态。"
        accent="rose"
      />
      {/* 阶段 KPI 卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {funnelData.map((item, index) => {
          const cfg = stageConfigs[index] || stageConfigs[0];
          const conv = calculateConversion(index);
          return (
            <Col xs={24} sm={12} lg={6} key={item.stage}>
              <Card bordered={false} style={{ background: cfg.gradient, borderRadius: 12 }} styles={{ body: { padding: '20px 24px' } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 8 }}>{item.stage}</div>
                    <div style={{ color: '#fff', fontSize: 28, fontWeight: 700 }}>{item.count}</div>
                    {index > 0 && (
                      <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 4 }}>
                        转化率 {conv}%
                      </div>
                    )}
                  </div>
                  <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: '#fff' }}>
                    {cfg.icon}
                  </div>
                </div>
              </Card>
            </Col>
          );
        })}
      </Row>

      {/* 漏斗图 + 转化率 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <Card title="销售漏斗" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={funnelOption} style={{ height: 420 }} />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="阶段转化率" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={conversionOption} style={{ height: 420 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default FunnelAnalytics;
