import React, { useState, useEffect } from 'react';
import { Card, Row, Col } from 'antd';
import {
  FileTextOutlined,
  DollarOutlined,
  CheckCircleOutlined,
  PercentageOutlined,
  FileProtectOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader/PageHeader';

const CHART_COLORS = ['#5b8ff9', '#5ad8a6', '#f6bd16', '#ff6b6b', '#7262fd', '#6dc8ec', '#ff9845', '#f08bb4'];

const kpiConfigs = [
  { key: 'totalContracts', title: '合同总数', icon: <FileTextOutlined />, gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', suffix: '份' },
  { key: 'totalContractAmount', title: '合同总金额', icon: <DollarOutlined />, gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', suffix: '元', isMoney: true },
  { key: 'totalPaymentAmount', title: '回款总额', icon: <CheckCircleOutlined />, gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', suffix: '元', isMoney: true },
  { key: 'paymentRate', title: '回款率', icon: <PercentageOutlined />, gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', suffix: '%' },
];

const ContractAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>({});

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [contracts, payments] = await Promise.all([
        api.get('/contracts', { params: { limit: 1000 } }),
        api.get('/payments', { params: { limit: 1000 } }),
      ]);
      const contractData = contracts.data.contracts;
      const paymentData = payments.data.payments;

      const totalContractAmount = contractData.reduce((sum: number, c: any) => sum + c.amount, 0);
      const totalPaymentAmount = paymentData.reduce((sum: number, p: any) => sum + p.amount, 0);
      const paymentRate = totalContractAmount > 0 ? parseFloat((totalPaymentAmount / totalContractAmount * 100).toFixed(1)) : 0;

      const byStatus = contractData.reduce((acc: any, c: any) => {
        acc[c.status] = (acc[c.status] || 0) + 1;
        return acc;
      }, {});

      const paymentByMonth = paymentData.reduce((acc: any, p: any) => {
        const month = new Date(p.paymentDate).toISOString().slice(0, 7);
        acc[month] = (acc[month] || 0) + p.amount;
        return acc;
      }, {});

      setStats({
        totalContracts: contractData.length,
        totalContractAmount,
        totalPaymentAmount,
        paymentRate,
        byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
        paymentTrend: Object.entries(paymentByMonth)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([month, amount]) => ({ month, amount })),
      });
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  const formatMoney = (val: number) => val >= 10000 ? `${(val / 10000).toFixed(2)}万` : val.toFixed(2);

  // 回款趋势面积图
  const trendOption = {
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
      formatter: (params: any) => {
        const p = params[0];
        return `${p.name}<br/>${p.marker} 回款金额: \uFFE5${Number(p.value).toLocaleString()}`;
      },
    },
    grid: { top: 20, right: 20, bottom: 30, left: 60 },
    xAxis: {
      type: 'category',
      data: (stats.paymentTrend || []).map((i: any) => i.month),
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#999' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
      axisLabel: { color: '#999', formatter: (v: number) => v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v },
    },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { width: 3, color: '#5b8ff9' },
      itemStyle: { color: '#5b8ff9', borderWidth: 2, borderColor: '#fff' },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(91,143,249,0.3)' },
            { offset: 1, color: 'rgba(91,143,249,0.02)' },
          ],
        },
      },
      data: (stats.paymentTrend || []).map((i: any) => i.amount),
    }],
  };

  // 合同状态环形图
  const statusOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} 份 ({d}%)', backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    color: CHART_COLORS,
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '42%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}\n{d}%', color: '#666' },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.15)' } },
      data: (stats.byStatus || []).map((i: any) => ({ value: i.count, name: i.status })),
    }],
  };

  // 合同金额 vs 回款金额仪表盘
  const gaugeOption = {
    series: [{
      type: 'gauge',
      startAngle: 200,
      endAngle: -20,
      min: 0,
      max: 100,
      center: ['50%', '55%'],
      radius: '80%',
      itemStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 1, y2: 0,
          colorStops: [
            { offset: 0, color: '#ff6b6b' },
            { offset: 0.5, color: '#f6bd16' },
            { offset: 1, color: '#5ad8a6' },
          ],
        },
      },
      progress: { show: true, width: 14 },
      pointer: { show: false },
      axisLine: { lineStyle: { width: 14, color: [[1, '#e0e0e0']] } },
      axisTick: { show: false },
      splitLine: { show: false },
      axisLabel: { show: false },
      detail: {
        valueAnimation: true,
        formatter: '{value}%',
        fontSize: 28,
        fontWeight: 'bold',
        color: '#333',
        offsetCenter: [0, '10%'],
      },
      title: { offsetCenter: [0, '35%'], fontSize: 14, color: '#999' },
      data: [{ value: stats.paymentRate || 0, name: '回款率' }],
    }],
  };

  return (
    <div style={{ minHeight: '100%' }}>
      <PageHeader
        pill="Contract Analytics"
        pillIcon={<FileProtectOutlined />}
        title="合同分析"
        gradientSuffix="· Contract"
        subtitle="合同金额、签约率与履约表现统计。"
        accent="emerald"
      />
      {/* KPI 卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {kpiConfigs.map((cfg) => {
          const raw = stats[cfg.key] || 0;
          const displayVal = cfg.isMoney ? formatMoney(raw) : typeof raw === 'number' ? raw.toLocaleString() : raw;
          return (
            <Col xs={24} sm={12} lg={6} key={cfg.key}>
              <Card bordered={false} style={{ background: cfg.gradient, borderRadius: 12 }} styles={{ body: { padding: '20px 24px' } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 8 }}>{cfg.title}</div>
                    <div style={{ color: '#fff', fontSize: 28, fontWeight: 700 }}>
                      {displayVal}
                      <span style={{ fontSize: 14, fontWeight: 400, marginLeft: 4 }}>{cfg.suffix}</span>
                    </div>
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

      {/* 回款趋势 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={24}>
          <Card title="回款趋势" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={trendOption} style={{ height: 320 }} />
          </Card>
        </Col>
      </Row>

      {/* 合同状态 + 回款率仪表盘 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="合同状态分布" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={statusOption} style={{ height: 340 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="回款进度" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={gaugeOption} style={{ height: 340 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default ContractAnalytics;
