//员工业绩分析
import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Table, Select } from 'antd';
import { Column } from '@ant-design/plots';
import api from '../../services/api';

const { Option } = Select;

const EmployeeAnalytics: React.FC = () => {
    const [loading, setLoading] = useState(false);
    const [stats, setStats] = useState<any[]>([]);
    const [department, setDepartment] = useState('');
    const [departments, setDepartments] = useState<any[]>([]);

    useEffect(() => {
        fetchDepartments();
    }, []);

    useEffect(() => {
        fetchData();
    }, [department]);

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
                api.get('/follow-ups', { params: { limit: 1000 } })
            ]);

            const empStats = employees.data.employees.map((emp: any) => {
                const empOrders = orders.data.orders.filter((o: any) => o.salesPerson === emp.name);
                const empContracts = contracts.data.contracts.filter((c: any) => c.salesPerson === emp.name);
                const empFollowUps = followUps.data.followUps.filter((f: any) => f.userName === emp.name);

                return {
                    name: emp.name,
                    department: emp.departmentName,
                    position: emp.position,
                    orderCount: empOrders.length,
                    contractCount: empContracts.length,
                    followUpCount: empFollowUps.length,
                    orderAmount: empOrders.reduce((sum: number, o: any) => sum + o.totalAmount, 0),
                    contractAmount: empContracts.reduce((sum: number, c: any) => sum + c.amount, 0)
                };
            });

            setStats(empStats.sort((a, b) => b.orderAmount - a.orderAmount));
        } catch (error) {
            console.error('获取数据失败', error);
        }
        setLoading(false);
    };

    const columns = [
        { title: '员工', dataIndex: 'name', key: 'name', fixed: 'left' as const, width: 100 },
        { title: '部门', dataIndex: 'department', key: 'department', width: 120 },
        { title: '职位', dataIndex: 'position', key: 'position', width: 100 },
        { title: '订单数', dataIndex: 'orderCount', key: 'orderCount', width: 80 },
        { title: '合同数', dataIndex: 'contractCount', key: 'contractCount', width: 80 },
        { title: '跟进数', dataIndex: 'followUpCount', key: 'followUpCount', width: 80 },
        {
            title: '订单金额',
            dataIndex: 'orderAmount',
            key: 'orderAmount',
            width: 120,
            render: (val: number) => `¥${val.toFixed(2)}`,
            sorter: (a: any, b: any) => a.orderAmount - b.orderAmount
        },
        {
            title: '合同金额',
            dataIndex: 'contractAmount',
            key: 'contractAmount',
            width: 120,
            render: (val: number) => `¥${val.toFixed(2)}`,
            sorter: (a: any, b: any) => a.contractAmount - b.contractAmount
        }
    ];

    const top10 = stats.slice(0, 10);

    return (
        <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={24}>
                    <Select
                        placeholder="选择部门筛选"
                        style={{ width: 200 }}
                        allowClear
                        value={department || undefined}
                        onChange={(val) => setDepartment(val || '')}
                    >
                        {departments.map(dept => (
                            <Option key={dept._id} value={dept._id}>{dept.name}</Option>
                        ))}
                    </Select>
                </Col>
            </Row>

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={24}>
                    <Card title="员工业绩TOP10（按订单金额）" loading={loading}>
                        <Column
                            data={top10}
                            xField="name"
                            yField="orderAmount"
                            label={{ position: 'middle' as const }}
                            height={300}
                        />
                    </Card>
                </Col>
            </Row>

            <Card title="员工业绩详情" loading={loading}>
                <Table
                    columns={columns}
                    dataSource={stats}
                    rowKey="name"
                    scroll={{ x: 900 }}
                    pagination={{ pageSize: 20 }}
                />
            </Card>
        </div>
    );
};

export default EmployeeAnalytics;
