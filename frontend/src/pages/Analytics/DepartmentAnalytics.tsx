//部门业绩分析
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table } from 'antd';
import { Column } from '@ant-design/plots';
import api from '../../services/api';

const DepartmentAnalytics: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<any[]>([]);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [departments, orders, contracts] = await Promise.all([
                api.get('/departments', { params: { limit: 1000 } }),
                api.get('/orders', { params: { limit: 1000 } }),
                api.get('/contracts', { params: { limit: 1000 } })
            ]);

            const deptStats = departments.data.departments.map((dept: any) => {
                const deptOrders = orders.data.orders.filter((o: any) => o.departmentName === dept.name);
                const deptContracts = contracts.data.contracts.filter((c: any) => c.departmentName === dept.name);

                return {
                    name: dept.name,
                    employeeCount: dept.employeeCount || 0,
                    orderCount: deptOrders.length,
                    contractCount: deptContracts.length,
                    orderAmount: deptOrders.reduce((sum: number, o: any) => sum + o.totalAmount, 0),
                    contractAmount: deptContracts.reduce((sum: number, c: any) => sum + c.amount, 0)
                };
            });

            setStats(deptStats);
        } catch (error) {
            console.error('获取数据失败', error);
        }
        setLoading(false);
    };

    const columns = [
        { title: '部门', dataIndex: 'name', key: 'name' },
        { title: '员工数', dataIndex: 'employeeCount', key: 'employeeCount' },
        { title: '订单数', dataIndex: 'orderCount', key: 'orderCount' },
        { title: '合同数', dataIndex: 'contractCount', key: 'contractCount' },
        {
            title: '订单金额',
            dataIndex: 'orderAmount',
            key: 'orderAmount',
            render: (val: number) => `¥${val.toFixed(2)}`
        },
        {
            title: '合同金额',
            dataIndex: 'contractAmount',
            key: 'contractAmount',
            render: (val: number) => `¥${val.toFixed(2)}`
        }
    ];

    return (
        <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={12}>
                    <Card title="部门订单金额对比" loading={loading}>
                        <Column
                            data={stats}
                            xField="name"
                            yField="orderAmount"
                            label={{ position: 'middle' as const }}
                            height={300}
                        />
                    </Card>
                </Col>
                <Col span={12}>
                    <Card title="部门合同金额对比" loading={loading}>
                        <Column
                            data={stats}
                            xField="name"
                            yField="contractAmount"
                            label={{ position: 'middle' as const }}
                            height={300}
                        />
                    </Card>
                </Col>
            </Row>

            <Card title="部门业绩详情" loading={loading}>
                <Table
                    columns={columns}
                    dataSource={stats}
                    rowKey="name"
                    pagination={false}
                />
            </Card>
        </div>
    );
};

export default DepartmentAnalytics;
