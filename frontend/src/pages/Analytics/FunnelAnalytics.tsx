//销售漏斗分析
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Progress } from 'antd';
import { Funnel } from '@ant-design/plots';
import api from '../../services/api';

const FunnelAnalytics: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [funnelData, setFunnelData] = useState<any[]>([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [opportunities, orders, contracts, payments] = await Promise.all([
                api.get('/opportunities', { params: { limit: 1000 } }),
                api.get('/orders', { params: { limit: 1000 } }),
                api.get('/contracts', { params: { limit: 1000 } }),
                api.get('/payments', { params: { limit: 1000 } })
            ]);

            const data = [
                { stage: '销售机会', count: opportunities.data.pagination.total },
                { stage: '订单', count: orders.data.pagination.total },
                { stage: '合同', count: contracts.data.pagination.total },
                { stage: '回款', count: payments.data.pagination.total }
            ];

            setFunnelData(data);
        } catch (error) {
            console.error('获取数据失败', error);
        }
        setLoading(false);
    };

    const config = {
        data: funnelData,
        xField: 'stage',
        yField: 'count',
        legend: false,
        label: {
            style: {
                fill: '#fff',
                fontSize: 14,
            },
        },
        conversionTag: {
            style: {
                fontSize: 12,
            },
        },
    };

    const calculateConversion = (index: number): string => {
        if (index === 0 || !funnelData[index] || !funnelData[index - 1]) return '0';
        return ((funnelData[index].count / funnelData[index - 1].count) * 100).toFixed(2);
    };

    return (
        <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
                {funnelData.map((item, index) => (
                    <Col span={6} key={item.stage}>
                        <Card>
                            <Statistic
                                title={item.stage}
                                value={item.count}
                                suffix={index > 0 && (
                                    <div style={{ fontSize: 14, color: '#999' }}>
                                        转化率: {calculateConversion(index)}%
                                    </div>
                                )}
                            />
                            {index > 0 && (
                                <Progress
                                    percent={parseFloat(calculateConversion(index))}
                                    size="small"
                                    status="active"
                                />
                            )}
                        </Card>
                    </Col>
                ))}
            </Row>

            <Card title="销售漏斗" loading={loading}>
                <Funnel {...config} height={400} />
            </Card>
        </div>
    );
};

export default FunnelAnalytics;
