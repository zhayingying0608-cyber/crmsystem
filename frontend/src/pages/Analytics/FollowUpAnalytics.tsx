//客户跟进分析
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic } from 'antd';
import { Line, Column } from '@ant-design/plots';
import api from '../../services/api';
import dayjs from 'dayjs';

const FollowUpAnalytics: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<any>({});

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const response = await api.get('/follow-ups', { params: { limit: 1000 } });
            const followUps = response.data.followUps;

            // 按类型统计
            const byType = followUps.reduce((acc: any, f: any) => {
                acc[f.type] = (acc[f.type] || 0) + 1;
                return acc;
            }, {});

            // 按状态统计
            const byStatus = followUps.reduce((acc: any, f: any) => {
                acc[f.status] = (acc[f.status] || 0) + 1;
                return acc;
            }, {});

            // 按日期统计（最近30天）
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
                byType: Object.entries(byType).map(([type, count]) => ({ type, count })),
                byStatus: Object.entries(byStatus).map(([status, count]) => ({ status, count })),
                trend: last30Days
            });
        } catch (error) {
            console.error('获取数据失败', error);
        }
        setLoading(false);
    };

    return (
        <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                    <Card>
                        <Statistic title="跟进总数" value={stats.total || 0} />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="已完成"
                            value={stats.byStatus?.find((s: any) => s.status === '已完成')?.count || 0}
                            valueStyle={{ color: '#3f8600' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="进行中"
                            value={stats.byStatus?.find((s: any) => s.status === '进行中')?.count || 0}
                            valueStyle={{ color: '#1890ff' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="平均跟进频率"
                            value={(stats.total / 30).toFixed(1)}
                            suffix="次/天"
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={24}>
                    <Card title="跟进趋势（最近30天）" loading={loading}>
                        <Line
                            data={stats.trend || []}
                            xField="date"
                            yField="count"
                            point={{ size: 3 }}
                            height={300}
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={16}>
                <Col span={12}>
                    <Card title="跟进方式分布" loading={loading}>
                        <Column
                            data={stats.byType || []}
                            xField="type"
                            yField="count"
                            label={{ position: 'middle' as const }}
                            height={300}
                        />
                    </Card>
                </Col>
                <Col span={12}>
                    <Card title="跟进状态分布" loading={loading}>
                        <Column
                            data={stats.byStatus || []}
                            xField="status"
                            yField="count"
                            label={{ position: 'middle' as const }}
                            height={300}
                        />
                    </Card>
                </Col>
            </Row>
        </div>
    );
};

export default FollowUpAnalytics;
