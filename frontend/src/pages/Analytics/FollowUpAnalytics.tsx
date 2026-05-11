import React, { useState, useEffect } from 'react';
import { Card, Row, Col } from 'antd';
import {
  PhoneOutlined,
  CheckCircleOutlined,
  SyncOutlined,
  FieldTimeOutlined,
  MessageOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../../services/api';
import dayjs from 'dayjs';
import PageHeader from '../../components/PageHeader/PageHeader';

const CHART_COLORS = ['#5b8ff9', '#5ad8a6', '#f6bd16', '#ff6b6b', '#7262fd', '#6dc8ec', '#ff9845', '#f08bb4'];

const kpiConfigs = [
  { key: 'total', title: '跟进总数', icon: <PhoneOutlined />, gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
  { key: 'done', title: '已完成', icon: <CheckCircleOutlined />, gradient: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
  { key: 'ongoing', title: '进行中', icon: <SyncOutlined />, gradient: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' },
  { key: 'avgPerDay', title: '平均跟进频率', icon: <FieldTimeOutlined />, gradient: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', suffix: '次/天' },
];

const FollowUpAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any>({});

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await api.get('/follow-ups', { params: { limit: 1000 } });
      const followUps = response.data.followUps;

      const byType = followUps.reduce((acc: any, f: any) => {
        acc[f.type] = (acc[f.type] || 0) + 1;
        return acc;
      }, {});
      const byStatus = followUps.reduce((acc: any, f: any) => {
        acc[f.status] = (acc[f.status] || 0) + 1;
        return acc;
      }, {});

      const last30Days = Array.from({ length: 30 }, (_, i) => {
        const date = dayjs().subtract(29 - i, 'day').format('MM-DD');
        return { date, count: 0 };
      });
      followUps.forEach((f: any) => {
        const date = dayjs(f.followUpDate).format('MM-DD');
        const item = last30Days.find(d => d.date === date);
        if (item) item.count++;
      });

      setStats({
        total: followUps.length,
        done: byStatus['已完成'] || 0,
        ongoing: byStatus['进行中'] || 0,
        avgPerDay: (followUps.length / 30).toFixed(1),
        byType: Object.entries(byType).map(([type, count]) => ({ type, count })),
        byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
        trend: last30Days,
      });
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  const kpiValues: Record<string, any> = {
    total: stats.total || 0,
    done: stats.done || 0,
    ongoing: stats.ongoing || 0,
    avgPerDay: stats.avgPerDay || '0.0',
  };

  // 趋势面积图
  const trendOption = {
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    grid: { top: 20, right: 20, bottom: 30, left: 50 },
    xAxis: {
      type: 'category',
      data: (stats.trend || []).map((i: any) => i.date),
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#999', interval: 4 },
    },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } }, axisLabel: { color: '#999' } },
    series: [{
      type: 'line',
      smooth: true,
      symbol: 'circle',
      symbolSize: 6,
      lineStyle: { width: 3, color: '#7262fd' },
      itemStyle: { color: '#7262fd', borderWidth: 2, borderColor: '#fff' },
      areaStyle: {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(114,98,253,0.3)' },
            { offset: 1, color: 'rgba(114,98,253,0.02)' },
          ],
        },
      },
      data: (stats.trend || []).map((i: any) => i.count),
    }],
  };

  // 跟进方式环形图
  const typeOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} 次 ({d}%)', backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    color: CHART_COLORS,
    series: [{
      type: 'pie',
      radius: ['45%', '70%'],
      center: ['50%', '42%'],
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: true, formatter: '{b}\n{d}%', color: '#666' },
      emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.15)' } },
      data: (stats.byType || []).map((i: any) => ({ value: i.count, name: i.type })),
    }],
  };

  // 跟进状态柱状图
  const statusOption = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    grid: { top: 20, right: 20, bottom: 30, left: 60 },
    xAxis: {
      type: 'category',
      data: (stats.byStatus || []).map((i: any) => i.status),
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666' },
    },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } }, axisLabel: { color: '#999' } },
    series: [{
      type: 'bar',
      barWidth: '45%',
      itemStyle: {
        borderRadius: [6, 6, 0, 0],
        color: (params: any) => CHART_COLORS[params.dataIndex % CHART_COLORS.length],
      },
      label: { show: true, position: 'top', color: '#666' },
      data: (stats.byStatus || []).map((i: any) => i.count),
    }],
  };

  return (
    <div style={{ minHeight: '100%' }}>
      <PageHeader
        pill="Follow-up Analytics"
        pillIcon={<MessageOutlined />}
        title="跟进分析"
        gradientSuffix="· Follow-up"
        subtitle="跟进频次、效果与团队执行情况。"
        accent="rose"
      />
      {/* KPI 卡片 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        {kpiConfigs.map((cfg) => (
          <Col xs={24} sm={12} lg={6} key={cfg.key}>
            <Card bordered={false} style={{ background: cfg.gradient, borderRadius: 12 }} styles={{ body: { padding: '20px 24px' } }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, marginBottom: 8 }}>{cfg.title}</div>
                  <div style={{ color: '#fff', fontSize: 28, fontWeight: 700 }}>
                    {kpiValues[cfg.key]}
                    {cfg.suffix && <span style={{ fontSize: 14, fontWeight: 400, marginLeft: 4 }}>{cfg.suffix}</span>}
                  </div>
                </div>
                <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, color: '#fff' }}>
                  {cfg.icon}
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 趋势图 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={24}>
          <Card title="跟进趋势（最近30天）" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={trendOption} style={{ height: 320 }} />
          </Card>
        </Col>
      </Row>

      {/* 方式 + 状态 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="跟进方式分布" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={typeOption} style={{ height: 340 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="跟进状态分布" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={statusOption} style={{ height: 340 }} />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default FollowUpAnalytics;
