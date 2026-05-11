import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Tag } from 'antd';
import {
  TeamOutlined,
  TrophyFilled,
  ApartmentOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../../services/api';
import PageHeader from '../../components/PageHeader/PageHeader';

const CHART_COLORS = ['#5b8ff9', '#5ad8a6', '#f6bd16', '#ff6b6b', '#7262fd', '#6dc8ec', '#ff9845', '#f08bb4'];

const DepartmentAnalytics: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<any[]>([]);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [departments, employees, orders, contracts] = await Promise.all([
        api.get('/departments', { params: { limit: 1000 } }),
        api.get('/employees', { params: { limit: 1000 } }),
        api.get('/orders', { params: { limit: 1000 } }),
        api.get('/contracts', { params: { limit: 1000 } }),
      ]);

      const empDeptMap: Record<string, string> = {};
      employees.data.employees.forEach((emp: any) => {
        if (emp.name && emp.departmentName) empDeptMap[emp.name] = emp.departmentName;
      });

      const deptStats = departments.data.departments.map((dept: any) => {
        const deptOrders = orders.data.orders.filter((o: any) => empDeptMap[o.salesPersonName] === dept.name);
        const deptContracts = contracts.data.contracts.filter((c: any) => empDeptMap[c.salesPersonName] === dept.name);
        return {
          name: dept.name,
          employeeCount: dept.employeeCount || 0,
          orderCount: deptOrders.length,
          contractCount: deptContracts.length,
          orderAmount: deptOrders.reduce((sum: number, o: any) => sum + o.totalAmount, 0),
          contractAmount: deptContracts.reduce((sum: number, c: any) => sum + c.amount, 0),
        };
      });

      setStats(deptStats.sort((a: any, b: any) => b.orderAmount - a.orderAmount));
    } catch (error) {
      console.error('获取数据失败', error);
    }
    setLoading(false);
  };

  // 分组柱状图：订单金额 vs 合同金额
  const compareOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: { color: '#333' },
      formatter: (params: any) => {
        let result = `${params[0].name}<br/>`;
        params.forEach((p: any) => {
          result += `${p.marker} ${p.seriesName}: \uFFE5${Number(p.value).toLocaleString()}<br/>`;
        });
        return result;
      },
    },
    legend: { top: 8, right: 20, textStyle: { color: '#666' } },
    grid: { top: 50, right: 20, bottom: 30, left: 80 },
    xAxis: {
      type: 'category',
      data: stats.map(d => d.name),
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      axisLabel: { color: '#666' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' } },
      axisLabel: { color: '#999', formatter: (v: number) => v >= 10000 ? `${(v / 10000).toFixed(0)}万` : v },
    },
    series: [
      {
        name: '订单金额',
        type: 'bar',
        barWidth: '30%',
        barGap: '20%',
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#5b8ff9' }, { offset: 1, color: '#85b8ff' }] },
        },
        data: stats.map(d => d.orderAmount),
      },
      {
        name: '合同金额',
        type: 'bar',
        barWidth: '30%',
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: '#5ad8a6' }, { offset: 1, color: '#89e8c8' }] },
        },
        data: stats.map(d => d.contractAmount),
      },
    ],
  };

  // 部门订单数+合同数雷达图
  const radarOption = {
    tooltip: { backgroundColor: 'rgba(255,255,255,0.95)', borderColor: '#eee', borderWidth: 1, textStyle: { color: '#333' } },
    legend: { bottom: 0, textStyle: { color: '#666' } },
    radar: {
      indicator: stats.map(d => ({ name: d.name, max: Math.max(...stats.map(s => Math.max(s.orderCount, s.contractCount)), 1) * 1.2 })),
      shape: 'polygon',
      splitArea: { areaStyle: { color: ['rgba(91,143,249,0.02)', 'rgba(91,143,249,0.04)'] } },
      axisLine: { lineStyle: { color: '#e0e0e0' } },
      splitLine: { lineStyle: { color: '#e0e0e0' } },
    },
    series: [{
      type: 'radar',
      data: [
        { value: stats.map(d => d.orderCount), name: '订单数', lineStyle: { color: '#5b8ff9' }, itemStyle: { color: '#5b8ff9' }, areaStyle: { color: 'rgba(91,143,249,0.2)' } },
        { value: stats.map(d => d.contractCount), name: '合同数', lineStyle: { color: '#5ad8a6' }, itemStyle: { color: '#5ad8a6' }, areaStyle: { color: 'rgba(90,216,166,0.2)' } },
      ],
    }],
  };

  const maxOrderAmount = stats.length > 0 ? stats[0].orderAmount : 1;

  const columns = [
    {
      title: '排名',
      key: 'rank',
      width: 70,
      render: (_: any, __: any, index: number) => (
        index < 3
          ? <TrophyFilled style={{ color: ['#faad14', '#bfbfbf', '#d48265'][index], fontSize: 18 }} />
          : <span style={{ display: 'inline-block', width: 22, height: 22, lineHeight: '22px', textAlign: 'center', borderRadius: '50%', background: '#f0f0f0', color: '#999', fontSize: 12 }}>{index + 1}</span>
      ),
    },
    { title: '部门', dataIndex: 'name', key: 'name', render: (v: string) => <span style={{ fontWeight: 600 }}>{v}</span> },
    { title: '员工数', dataIndex: 'employeeCount', key: 'employeeCount', render: (v: number) => <Tag color="blue">{v} 人</Tag> },
    { title: '订单数', dataIndex: 'orderCount', key: 'orderCount' },
    { title: '合同数', dataIndex: 'contractCount', key: 'contractCount' },
    {
      title: '订单金额',
      dataIndex: 'orderAmount',
      key: 'orderAmount',
      render: (val: number) => <span style={{ fontWeight: 600, color: '#5b8ff9' }}>{"\uFFE5"}{val.toLocaleString()}</span>,
      sorter: (a: any, b: any) => a.orderAmount - b.orderAmount,
    },
    {
      title: '合同金额',
      dataIndex: 'contractAmount',
      key: 'contractAmount',
      render: (val: number) => <span style={{ fontWeight: 600, color: '#5ad8a6' }}>{"\uFFE5"}{val.toLocaleString()}</span>,
      sorter: (a: any, b: any) => a.contractAmount - b.contractAmount,
    },
  ];

  return (
    <div style={{ minHeight: '100%' }}>
      <PageHeader
        pill="Department Analytics"
        pillIcon={<ApartmentOutlined />}
        title="部门分析"
        gradientSuffix="· Department"
        subtitle="按部门维度的业绩、合同与跟进对比。"
        accent="cyan"
      />
      {/* 金额对比 + 雷达图 */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} lg={14}>
          <Card title="部门业绩对比" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={compareOption} style={{ height: 380 }} />
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card title="订单/合同数量分布" bordered={false} style={{ borderRadius: 12 }} styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }} loading={loading}>
            <ReactECharts option={radarOption} style={{ height: 380 }} />
          </Card>
        </Col>
      </Row>

      {/* 详情表格 */}
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card
            title="部门业绩详情"
            bordered={false}
            style={{ borderRadius: 12 }}
            styles={{ header: { borderBottom: 'none', paddingBottom: 0 } }}
            loading={loading}
          >
            <Table
              columns={columns}
              dataSource={stats}
              rowKey="name"
              pagination={false}
              style={{ marginTop: 8 }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DepartmentAnalytics;
