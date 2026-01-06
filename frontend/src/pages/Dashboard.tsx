import React, { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Spin, message } from 'antd';
import {
  UserOutlined,
  ShoppingCartOutlined,
  DollarOutlined,
  RiseOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import api from '../services/api';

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
    return <Spin size="large" style={{ display: 'block', textAlign: 'center', marginTop: 100 }} />;
  }

  const customerGrowth = data?.trends?.customerGrowth || [];
  const totalNewCustomers = customerGrowth.reduce((sum: number, item: any) => sum + (item.count || 0), 0);
  const yearsCount = customerGrowth.length;
  const avgYearlyNew = yearsCount ? (totalNewCustomers / yearsCount) : 0;
  const lastYear = customerGrowth[yearsCount - 1];
  const prevYear = customerGrowth[yearsCount - 2];
  const yearGrowthRate = prevYear && prevYear.count > 0
    ? ((lastYear.count - prevYear.count) / prevYear.count) * 100
    : 0;

  const customerGrowthOption = {
    title: { text: '客户增长趋势', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: customerGrowth.map((item: any) => item._id.year) || []
    },
    yAxis: { type: 'value', name: '新增客户数' },
    series: [
      {
        name: '新增客户数',
        type: 'line',
        smooth: true,
        data: customerGrowth.map((item: any) => item.count) || []
      }
    ]
  };

  const salesTrendOption = {
    title: { text: '销售趋势', left: 'center' },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: data?.trends?.salesTrend?.map((item: any) =>
        `${item._id.year}-${String(item._id.month).padStart(2, '0')}`
      ) || []
    },
    yAxis: [
      { type: 'value', name: '订单数' },
      { type: 'value', name: '金额(元)' }
    ],
    series: [
      {
        name: '订单数',
        type: 'bar',
        data: data?.trends?.salesTrend?.map((item: any) => item.count) || []
      },
      {
        name: '销售额',
        type: 'line',
        yAxisIndex: 1,
        data: data?.trends?.salesTrend?.map((item: any) => item.amount) || []
      }
    ]
  };

  const customerTypeOption = {
    title: { text: '客户类型分布', left: 'center' },
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: '60%',
      data: data?.distributions?.customerType?.map((item: any) => ({
        value: item.count,
        name: item._id
      })) || [],
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  };

  return (
    <div>
      <h1 style={{ marginBottom: 24 }}>仪表盘</h1>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总客户数"
              value={data?.overview?.totalCustomers || 0}
              prefix={<UserOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总订单数"
              value={data?.overview?.totalOrders || 0}
              prefix={<ShoppingCartOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总销售额"
              value={data?.overview?.totalRevenue || 0}
              prefix={<DollarOutlined />}
              precision={2}
              suffix="元"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均订单额"
              value={
                data?.overview?.totalOrders > 0
                  ? (data?.overview?.totalRevenue / data?.overview?.totalOrders).toFixed(2)
                  : 0
              }
              prefix={<RiseOutlined />}
              suffix="元"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Card>
            <ReactECharts option={salesTrendOption} style={{ height: 400 }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card>
            <ReactECharts option={customerTypeOption} style={{ height: 400 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={24}>
          <Card title="客户增长趋势（按年份）">
            <ReactECharts option={customerGrowthOption} style={{ height: 380 }} />
            <div style={{ marginTop: 12, color: '#555', fontSize: 13, lineHeight: 1.6 }}>
              <div>近 {yearsCount || 0} 年总新增客户：{totalNewCustomers}</div>
              <div>年均新增客户：{avgYearlyNew.toFixed(1)}</div>
              {yearsCount > 1 && (
                <div>
                  最近一年新增：{lastYear?.count || 0}，同比：
                  {yearGrowthRate.toFixed(1)}%
                </div>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="高价值客户TOP10">
            <div style={{ maxHeight: 400, overflowY: 'auto' }}>
              {data?.topLists?.customers?.map((customer: any, index: number) => (
                <div key={index} style={{
                  padding: '12px 0',
                  borderBottom: '1px solid #f0f0f0',
                  display: 'flex',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{customer.name}</div>
                    <div style={{ color: '#999', fontSize: 12 }}>{customer.company}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 'bold', color: '#1890ff' }}>
                      ${customer.totalAmount?.toLocaleString()}
                    </div>
                    <div style={{ color: '#999', fontSize: 12 }}>
                      {customer.totalOrders} 订单
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Col>
        <Col span={12}>
          {/* 预留：可以在这里接入销售漏斗或其他排行榜 */}
          <Card title="热门产品TOP10" style={{ height: 400, overflowY: 'auto' }}>
            {data?.topLists?.products?.map((product: any, index: number) => (
              <div
                key={index}
                style={{
                  padding: '12px 0',
                  borderBottom: '1px solid #f0f0f0',
                  display: 'flex',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                  <div style={{ color: '#999', fontSize: 12 }}>{product.code}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 'bold', color: '#1890ff' }}>
                    销量：{product.salesCount || 0}
                  </div>
                  <div style={{ color: '#999', fontSize: 12 }}>${product.price?.toLocaleString()}</div>
                </div>
              </div>
            ))}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;

