//客户分析
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, DatePicker, Space } from 'antd';
import { UserOutlined, RiseOutlined, FallOutlined, TeamOutlined } from '@ant-design/icons';
import { Column, Pie } from '@ant-design/plots';
import api from '../../services/api';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

const CustomerAnalytics: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<any>({});
    const [dateRange, setDateRange] = useState<any>([
        dayjs().subtract(30, 'day'),
        dayjs()
    ]);

    useEffect(() => {
        fetchData();
    }, [dateRange]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/customers', {
                params: { limit: 1000 }
            });
            const customers = response.data.customers;

            // 统计数据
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
                byType: Object.entries(byType).map(([type, count]) => ({ type, count })),
                byValue: Object.entries(byValue).map(([value, count]) => ({ value, count })),
                byIndustry: Object.entries(byIndustry).map(([industry, count]) => ({ industry, count }))
            });
        } catch (error) {
            console.error('获取数据失败', error);
        }
        setLoading(false);
    };

    const typeConfig = {
        data: stats.byType || [],
        xField: 'type',
        yField: 'count',
        label: {
            position: 'middle' as const,
            style: { fill: '#FFFFFF', opacity: 0.6 }
        },
        xAxis: { label: { autoHide: true, autoRotate: false } },
        meta: { type: { alias: '客户类型' }, count: { alias: '数量' } }
    };

    const valueConfig = {
        data: stats.byValue || [],
        angleField: 'count',
        colorField: 'value',
        radius: 0.8,
        label: { type: 'outer' as const, content: '{name} {percentage}' },
        interactions: [{ type: 'element-active' }]
    };

    return (
        <div>
            <Space style={{ marginBottom: 16 }}>
                <RangePicker
                    value={dateRange}
                    onChange={(dates) => setDateRange(dates)}
                />
            </Space>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="客户总数"
                            value={stats.total || 0}
                            prefix={<UserOutlined />}
                            valueStyle={{ color: '#3f8600' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="活跃客户"
                            value={stats.byType?.find((t: any) => t.type === '活跃客户')?.count || 0}
                            prefix={<RiseOutlined />}
                            valueStyle={{ color: '#cf1322' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="潜在客户"
                            value={stats.byType?.find((t: any) => t.type === '潜在客户')?.count || 0}
                            prefix={<TeamOutlined />}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="流失客户"
                            value={stats.byType?.find((t: any) => t.type === '流失客户')?.count || 0}
                            prefix={<FallOutlined />}
                            valueStyle={{ color: '#999' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={16}>
                <Col span={12}>
                    <Card title="客户类型分布" loading={loading}>
                        <Column {...typeConfig} height={300} />
                    </Card>
                </Col>
                <Col span={12}>
                    <Card title="客户价值分布" loading={loading}>
                        <Pie {...valueConfig} height={300} />
                    </Card>
                </Col>
            </Row>

            <Row gutter={16} style={{ marginTop: 16 }}>
                <Col span={24}>
                    <Card title="行业分布" loading={loading}>
                        <Column
                            data={stats.byIndustry || []}
                            xField="industry"
                            yField="count"
                            label={{
                                position: 'middle' as const,
                                style: { fill: '#FFFFFF', opacity: 0.6 }
                            }}
                            height={300}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default CustomerAnalytics;
