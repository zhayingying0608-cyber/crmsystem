//合同回款分析
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic } from 'antd';
import { DollarOutlined, FileTextOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { Column, Area } from '@ant-design/plots';
import api from '../../services/api';

const ContractAnalytics: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<any>({});

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [contracts, payments] = await Promise.all([
                api.get('/contracts', { params: { limit: 1000 } }),
                api.get('/payments', { params: { limit: 1000 } })
            ]);

            const contractData = contracts.data.contracts;
            const paymentData = payments.data.payments;

            const totalContractAmount = contractData.reduce((sum: number, c: any) => sum + c.amount, 0);
            const totalPaymentAmount = paymentData.reduce((sum: number, p: any) => sum + p.amount, 0);
            const paymentRate = totalContractAmount > 0 ? (totalPaymentAmount / totalContractAmount * 100).toFixed(2) : 0;

            // 按状态统计合同
            const byStatus = contractData.reduce((acc: any, c: any) => {
                acc[c.status] = (acc[c.status] || 0) + 1;
                return acc;
            }, {});

            // 按月统计回款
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
                paymentTrend: Object.entries(paymentByMonth).map(([month, amount]) => ({ month, amount }))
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
                        <Statistic
                            title="合同总数"
                            value={stats.totalContracts || 0}
                            prefix={<FileTextOutlined />}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="合同总金额"
                            value={stats.totalContractAmount || 0}
                            prefix={<DollarOutlined />}
                            precision={2}
                            suffix="元"
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="回款总额"
                            value={stats.totalPaymentAmount || 0}
                            prefix={<CheckCircleOutlined />}
                            precision={2}
                            suffix="元"
                            valueStyle={{ color: '#3f8600' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="回款率"
                            value={stats.paymentRate || 0}
                            suffix="%"
                            valueStyle={{ color: '#cf1322' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={24}>
                    <Card title="回款趋势" loading={loading}>
                        <Area
                            data={stats.paymentTrend || []}
                            xField="month"
                            yField="amount"
                            height={300}
                            smooth
                        />
                    </Card>
                </Col>
            </Row>

            <Row gutter={16}>
                <Col span={24}>
                    <Card title="合同状态分布" loading={loading}>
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

export default ContractAnalytics;
