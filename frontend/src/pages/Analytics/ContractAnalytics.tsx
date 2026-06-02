import React, { useState, useEffect } from 'react';
import { Row, Col } from 'antd';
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
import InsightStatCard from '../../components/Surface/InsightStatCard';
import InsightPanel from '../../components/Surface/InsightPanel';

const CHART_COLORS = ['#5b8ff9', '#5ad8a6', '#f6bd16', '#ff6b6b', '#7262fd', '#6dc8ec', '#ff9845', '#f08bb4'];

const kpiConfigs = [
  { key: 'totalContracts', title: '合同总数', icon: <FileTextOutlined />, accent: 'violet' as const, suffix: '份' },
  { key: 'totalContractAmount', title: '合同总金额', icon: <DollarOutlined />, accent: 'cyan' as const, suffix: '元', isMoney: true },
  { key: 'totalPaymentAmount', title: '回款总额', icon: <CheckCircleOutlined />, accent: 'emerald' as const, suffix: '元', isMoney: true },
  { key: 'paymentRate', title: '回款率', icon: <PercentageOutlined />, accent: 'rose' as const, suffix: '%' },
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

      setStats({
        totalContracts: contractData.length,
        totalContractAmount,
        totalPaymentAmount,
        paymentRate,
        byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
      });
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  const formatMoney = (val: number) => val >= 10000 ? `${(val / 10000).toFixed(2)}万` : val.toFixed(2);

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
              <InsightStatCard
                accent={cfg.accent}
                label={cfg.title}
                value={displayVal}
                suffix={cfg.suffix}
                icon={cfg.icon}
              />
            </Col>
          );
        })}
      </Row>

      {/* 合同状态 + 回款率仪表盘 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <InsightPanel title="合同状态分布" loading={loading}>
            <ReactECharts option={statusOption} style={{ height: 340 }} />
          </InsightPanel>
        </Col>
        <Col xs={24} lg={12}>
          <InsightPanel title="回款进度" loading={loading}>
            <ReactECharts option={gaugeOption} style={{ height: 340 }} />
          </InsightPanel>
        </Col>
      </Row>
    </div>
  );
};

export default ContractAnalytics;
