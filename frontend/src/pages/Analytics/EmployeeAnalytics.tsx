import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Select, Tag } from 'antd';
import {
  FilterOutlined,
  TrophyFilled,
  CrownFilled,
  FireFilled,
  IdcardOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader/PageHeader';
import LabeledFilterItem from '../../components/Filters/LabeledFilterItem';

const CHART_COLORS = ['#5b8ff9', '#5ad8a6', '#f6bd16', '#ff6b6b', '#7262fd', '#6dc8ec', '#ff9845', '#f08bb4'];

const EmployeeAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any[]>([]);
  const [department, setDepartment] = useState('');
  const [departments, setDepartments] = useState<any[]>([]);

  useEffect(() => { fetchDepartments(); }, []);
  useEffect(() => { fetchData(); }, [department]);

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/departments', { params: { limit: 1000 } });
      setDepartments(response.data.departments);
    } catch (error) {
      console.error('获取部门失败', error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [employees, orders, contracts, followUps] = await Promise.all([
        api.get('/employees', { params: { limit: 1000, departmentId: department } }),
        api.get('/orders', { params: { limit: 1000 } }),
        api.get('/contracts', { params: { limit: 1000 } }),
        api.get('/follow-ups', { params: { limit: 1000 } }),
      ]);

      const empStats = employees.data.employees.map((emp: any) => {
        const empOrders = orders.data.orders.filter((o: any) => o.salesPersonName === emp.name);
        const empContracts = contracts.data.contracts.filter((c: any) => c.salesPersonName === emp.name);
        const empFollowUps = followUps.data.followUps.filter((f: any) => f.userName === emp.name);
        return {
          name: emp.name,
          department: emp.departmentName,
          position: emp.position,
          orderCount: empOrders.length,
          contractCount: empContracts.length,
          followUpCount: empFollowUps.length,
          orderAmount: empOrders.reduce((sum: number, o: any) => sum + o.totalAmount, 0),
          contractAmount: empContracts.reduce((sum: number, c: any) => sum + c.amount, 0),
        };
      });

      setStats(empStats.sort((a: any, b: any) => b.orderAmount - a.orderAmount));
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  const top10 = stats.slice(0, 10);

  // 横向柱状图 TOP10
  const top10Reversed = [...top10].reverse();
  const barOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
      formatter: (params: any) => {
        const p = params[0];
        return `${p.name}<br/>${p.marker} 订单金额: \uFFE5${Number(p.value).toLocaleString()}`;
      },
    },
    grid: { top: 10, right: 80, bottom: 10, left: 90, containLabel: false },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
      axisLabel: { color: '#999', formatter: (v: number) => v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v },
    },
    yAxis: {
      type: 'category',
      data: top10Reversed.map(d => d.name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: '#666', fontWeight: 'bold' },
    },
    series: [{
      type: 'bar',
      barWidth: '55%',
      itemStyle: {
        borderRadius: [0, 6, 6, 0],
        color: (params: any) => {
          const i = top10Reversed.length - 1 - params.dataIndex;
          if (i < 3) return ['#faad14', '#bfbfbf', '#d48265'][i];
          return CHART_COLORS[params.dataIndex % CHART_COLORS.length];
        },
      },
      label: {
        show: true,
        position: 'right',
        formatter: (params: any) => `\uFFE5${Number(params.value).toLocaleString()}`,
        color: '#666',
        fontWeight: 'bold',
      },
      data: top10Reversed.map(d => d.orderAmount),
    }],
  };

  // 综合指标雷达图 TOP5
  const top5 = stats.slice(0, 5);
  const radarMax = {
    orderCount: Math.max(...top5.map(d => d.orderCount), 1) * 1.3,
    contractCount: Math.max(...top5.map(d => d.contractCount), 1) * 1.3,
    followUpCount: Math.max(...top5.map(d => d.followUpCount), 1) * 1.3,
    orderAmount: Math.max(...top5.map(d => d.orderAmount), 1) * 1.3,
    contractAmount: Math.max(...top5.map(d => d.contractAmount), 1) * 1.3,
  };
  const radarOption = {
    tooltip: { backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    radar: {
      indicator: [
        { name: '订单数', max: radarMax.orderCount },
        { name: '合同数', max: radarMax.contractCount },
        { name: '跟进数', max: radarMax.followUpCount },
        { name: '订单额', max: radarMax.orderAmount },
        { name: '合同额', max: radarMax.contractAmount },
      ],
      shape: 'polygon',
      splitArea: { areaStyle: { color: ['rgba(91,143,249,0.02)', 'rgba(91,143,249,0.04)'] } },
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      splitLine: { lineStyle: { color: '#e0e0e0' } },
    },
    series: [{
      type: 'radar',
      data: top5.map((d, i) => ({
        value: [d.orderCount, d.contractCount, d.followUpCount, d.orderAmount, d.contractAmount],
        name: d.name,
        lineStyle: { color: CHART_COLORS[i] },
        itemStyle: { color: CHART_COLORS[i] },
        areaStyle: { color: CHART_COLORS[i], opacity: 0.15 },
      })),
    }],
  };

  const getRankIcon = (index: number) => {
    if (index === 0) return <CrownFilled style={{ color: '#faad14', fontSize: 18 }} />;
    if (index === 1) return <TrophyFilled style={{ color: '#bfbfbf', fontSize: 16 }} />;
    if (index === 2) return <FireFilled style={{ color: '#d48265', fontSize: 16 }} />;
    return <span style={{ display: 'inline-block', width: 22, height: 22, lineHeight: '22px', textAlign: 'center', borderRadius: '50%', background: '#f0f0f0', color: '#999', fontSize: 12 }}>{index + 1}</span>;
  };

  const columns = [
    {
      title: '排名',
      key: 'rank',
      width: 70,
      render: (_: any, __: any, index: number) => getRankIcon(index),
    },
    { title: '员工', dataIndex: 'name', key: 'name', fixed: 'left' as const, width: 100, render: (v: string) => <span style={{ fontWeight: 600 }}>{v}</span> },
    { title: '部门', dataIndex: 'department', key: 'department', width: 120, render: (v: string) => <Tag color="blue">{v}</Tag> },
    { title: '职位', dataIndex: 'position', key: 'position', width: 100 },
    { title: '订单数', dataIndex: 'orderCount', key: 'orderCount', width: 80 },
    { title: '合同数', dataIndex: 'contractCount', key: 'contractCount', width: 80 },
    { title: '跟进数', dataIndex: 'followUpCount', key: 'followUpCount', width: 80 },
    {
      title: '订单金额',
      dataIndex: 'orderAmount',
      key: 'orderAmount',
      width: 130,
      render: (val: number) => <span style={{ fontWeight: 600, color: '#5b8ff9' }}>{"\uFFE5"}{val.toLocaleString()}</span>,
      sorter: (a: any, b: any) => a.orderAmount - b.orderAmount,
    },
    {
      title: '合同金额',
      dataIndex: 'contractAmount',
      key: 'contractAmount',
      width: 130,
      render: (val: number) => <span style={{ fontWeight: 600, color: '#5ad8a6' }}>{"\uFFE5"}{val.toLocaleString()}</span>,
      sorter: (a: any, b: any) => a.contractAmount - b.contractAmount,
    },
  ];

  return (
    <div style={{ minHeight: '100%' }}>
      <PageHeader
        pill="Employee Analytics"
        pillIcon={<IdcardOutlined />}
        title="员工分析"
        gradientSuffix="· Employee"
        subtitle="按员工维度的业绩排名与个人产出。"
        accent="indigo"
      />
      {/* 筛选器 */}
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
        <FilterOutlined style={{ color: '#999' }} />
        <LabeledFilterItem label="部门：" minWidth={300}>
          <Select
            placeholder="选择部门筛选"
            style={{ width: 220 }}
            allowClear
            value={department || undefined}
            onChange={(val) => setDepartment(val || '')}
          >
            {departments.map(dept => (
              <Select.Option key={dept._id} value={dept._id}>{dept.name}</Select.Option>
            ))}
          </Select>
        </LabeledFilterItem>
      </div>

      {/* TOP10 横向柱状图 + 雷达图 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={14}>
          <Card title="员工业绩 TOP10（按订单金额）" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={barOption} style={{ height: 400 }} />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="TOP5 综合能力雷达图" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={radarOption} style={{ height: 400 }} />
          </Card>
        </Col>
      </Row>

      {/* 详情表格 */}
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card title="员工业绩详情" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <Table
              columns={columns}
              dataSource={stats}
              rowKey="name"
              scroll={{ x: 1000 }}
              pagination={{ pageSize: 20 }}
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default EmployeeAnalytics;
