//员工管理
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Input, Space, Modal, Form, Select, Tag, message,
    Popconfirm, DatePicker, Card, Statistic, Row, Col
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, IdcardOutlined } from '@ant-design/icons';
import api from '../services/api';
import dayjs from 'dayjs';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;

interface Employee {
    _id: string;
    employeeNumber: string;
    name: string;
    username: string;
    email: string;
    phone: string;
    departmentId?: any;
    departmentName?: string;
    position: string;
    roleId?: any;
    roleName?: string;
    gender: string;
    birthDate?: string;
    hireDate: string;
    status: string;
    avatar?: string;
    address?: {
        province?: string;
        city?: string;
        district?: string;
        detail?: string;
    };
    emergencyContact?: {
        name?: string;
        relationship?: string;
        phone?: string;
    };
    notes?: string;
    createdAt: string;
}

const Employees: React.FC = () => {
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const [form] = Form.useForm();
    const [searchText, setSearchText] = useState('');
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [statusFilter, setStatusFilter] = useState('');
    const [departmentFilter, setDepartmentFilter] = useState('');
    const [departments, setDepartments] = useState<any[]>([]);
    const [roles, setRoles] = useState<any[]>([]);
    const [stats, setStats] = useState<any>({});

    useEffect(() => {
        fetchEmployees();
        fetchDepartments();
        fetchRoles();
        fetchStats();
    }, [searchText, pagination.current, pagination.pageSize, statusFilter, departmentFilter]);

    const fetchEmployees = async () => {
        setLoading(true);
        try {
            const response = await api.get('/employees', {
                params: {
                    page: pagination.current,
                    limit: pagination.pageSize,
                    search: searchText,
                    status: statusFilter,
                    departmentId: departmentFilter
                }
            });
            setEmployees(response.data.employees);
            setPagination(prev => ({ ...prev, total: response.data.pagination.total }));
        } catch (error) {
            message.error('获取员工列表失败');
        }
        setLoading(false);
    };

    const fetchDepartments = async () => {
        try {
            const response = await api.get('/departments', { params: { limit: 1000 } });
            setDepartments(response.data.departments);
        } catch (error) {
            console.error('获取部门列表失败', error);
        }
    };

    const fetchRoles = async () => {
        try {
            const response = await api.get('/roles/active/list');
            setRoles(response.data.roles);
        } catch (error) {
            console.error('获取角色列表失败', error);
        }
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/employees/stats/overview');
            setStats(response.data);
        } catch (error) {
            console.error('获取统计数据失败', error);
        }
    };

    const handleAdd = () => {
        setEditingEmployee(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: Employee) => {
        setEditingEmployee(record);
        form.setFieldsValue({
            ...record,
            departmentId: record.departmentId?._id,
            roleId: record.roleId?._id,
            birthDate: record.birthDate ? dayjs(record.birthDate) : null,
            hireDate: record.hireDate ? dayjs(record.hireDate) : null
        });
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/employees/${id}`);
            message.success('删除成功');
            fetchEmployees();
            fetchStats();
        } catch (error: any) {
            message.error(error.response?.data?.message || '删除失败');
        }
    };

    const handleBatchDelete = async () => {
        try {
            await api.delete('/employees/batch/delete', {
                data: { ids: selectedRowKeys }
            });
            message.success('批量删除成功');
            setSelectedRowKeys([]);
            fetchEmployees();
            fetchStats();
        } catch (error: any) {
            message.error(error.response?.data?.message || '批量删除失败');
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            const data = {
                ...values,
                birthDate: values.birthDate ? values.birthDate.toISOString() : null,
                hireDate: values.hireDate ? values.hireDate.toISOString() : null
            };

            if (editingEmployee) {
                await api.put(`/employees/${editingEmployee._id}`, data);
                message.success('更新成功');
            } else {
                await api.post('/employees', data);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchEmployees();
            fetchStats();
        } catch (error: any) {
            message.error(error.response?.data?.message || '操作失败');
        }
    };

    const columns = [
        {
            title: '员工编号',
            dataIndex: 'employeeNumber',
            key: 'employeeNumber',
            width: 120
        },
        {
            title: '姓名',
            dataIndex: 'name',
            key: 'name',
            width: 100
        },
        {
            title: '部门',
            dataIndex: 'departmentName',
            key: 'departmentName',
            width: 120
        },
        {
            title: '职位',
            dataIndex: 'position',
            key: 'position',
            width: 120
        },
        {
            title: '角色',
            dataIndex: 'roleName',
            key: 'roleName',
            width: 100
        },
        {
            title: '手机',
            dataIndex: 'phone',
            key: 'phone',
            width: 120
        },
        {
            title: '邮箱',
            dataIndex: 'email',
            key: 'email',
            width: 180
        },
        {
            title: '性别',
            dataIndex: 'gender',
            key: 'gender',
            width: 80
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
                const colorMap: any = {
                    '在职': 'green',
                    '离职': 'red',
                    '休假': 'orange'
                };
                return <Tag color={colorMap[status]}>{status}</Tag>;
            }
        },
        {
            title: '入职日期',
            dataIndex: 'hireDate',
            key: 'hireDate',
            width: 120,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD')
        },
        {
            title: '操作',
            key: 'action',
            fixed: 'right' as const,
            width: 150,
            render: (_: any, record: Employee) => (
                <Space size="small">
                    <Button
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                    >
                        编辑
                    </Button>
                    <Popconfirm
                        title="确定要删除吗？"
                        onConfirm={() => handleDelete(record._id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button type="link" danger icon={<DeleteOutlined />}>
                            删除
                        </Button>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    const rowSelection = {
        selectedRowKeys,
        onChange: (keys: React.Key[]) => setSelectedRowKeys(keys)
    };

    return (
        <div>
            <PageHeader
                pill="Employees"
                pillIcon={<IdcardOutlined />}
                title="员工管理"
                gradientSuffix="· Employee"
                subtitle="员工档案、岗位、入职信息与权限分配。"
                accent="indigo"
            />
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                    <Card>
                        <Statistic title="员工总数" value={stats.total || 0} />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="在职员工"
                            value={stats.byStatus?.find((s: any) => s._id === '在职')?.count || 0}
                            valueStyle={{ color: '#3f8600' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="离职员工"
                            value={stats.byStatus?.find((s: any) => s._id === '离职')?.count || 0}
                            valueStyle={{ color: '#cf1322' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="休假员工"
                            value={stats.byStatus?.find((s: any) => s._id === '休假')?.count || 0}
                            valueStyle={{ color: '#faad14' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Space style={{ marginBottom: 16 }} wrap>
                <LabeledFilterItem label="关键词：" minWidth={360}>
                    <Input
                        placeholder="搜索员工姓名、编号、邮箱或手机"
                        prefix={<SearchOutlined />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        style={{ width: 300 }}
                    />
                </LabeledFilterItem>
                <LabeledFilterItem label="状态：" minWidth={200}>
                    <Select
                        placeholder="状态筛选"
                        style={{ width: 120 }}
                        allowClear
                        value={statusFilter || undefined}
                        onChange={(value) => setStatusFilter(value || '')}
                    >
                        <Option value="在职">在职</Option>
                        <Option value="离职">离职</Option>
                        <Option value="休假">休假</Option>
                    </Select>
                </LabeledFilterItem>
                <LabeledFilterItem label="部门：" minWidth={240}>
                    <Select
                        placeholder="部门筛选"
                        style={{ width: 150 }}
                        allowClear
                        value={departmentFilter || undefined}
                        onChange={(value) => setDepartmentFilter(value || '')}
                    >
                        {departments.map(dept => (
                            <Option key={dept._id} value={dept._id}>{dept.name}</Option>
                        ))}
                    </Select>
                </LabeledFilterItem>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增员工
                </Button>
                {selectedRowKeys.length > 0 && (
                    <Popconfirm
                        title={`确定要删除选中的 ${selectedRowKeys.length} 名员工吗？`}
                        onConfirm={handleBatchDelete}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button danger>批量删除</Button>
                    </Popconfirm>
                )}
            </Space>

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={employees}
                rowKey="_id"
                loading={loading}
                pagination={{
                    ...pagination,
                    showSizeChanger: true,
                    showTotal: (total) => `共 ${total} 条记录`
                }}
                onChange={(newPagination) => {
                    setPagination({
                        current: newPagination.current || 1,
                        pageSize: newPagination.pageSize || 10,
                        total: pagination.total
                    });
                }}
                scroll={{ x: 1500 }}
            />

            <Modal
                title={editingEmployee ? '编辑员工' : '新增员工'}
                open={modalVisible}
                onOk={handleSubmit}
                onCancel={() => setModalVisible(false)}
                width={800}
                okText="确定"
                cancelText="取消"
            >
                <Form form={form} layout="vertical">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="name"
                                label="姓名"
                                rules={[{ required: true, message: '请输入姓名' }]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="username"
                                label="用户名"
                                rules={[{ required: true, message: '请输入用户名' }]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="email"
                                label="邮箱"
                                rules={[
                                    { required: true, message: '请输入邮箱' },
                                    { type: 'email', message: '请输入有效的邮箱地址' }
                                ]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="phone"
                                label="手机"
                                rules={[{ required: true, message: '请输入手机号' }]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="departmentId" label="部门">
                                <Select placeholder="请选择部门">
                                    {departments.map(dept => (
                                        <Option key={dept._id} value={dept._id}>{dept.name}</Option>
                                    ))}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="position"
                                label="职位"
                                rules={[{ required: true, message: '请输入职位' }]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="roleId" label="角色">
                                <Select placeholder="请选择角色">
                                    {roles.map(role => (
                                        <Option key={role._id} value={role._id}>{role.name}</Option>
                                    ))}
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="gender" label="性别">
                                <Select>
                                    <Option value="男">男</Option>
                                    <Option value="女">女</Option>
                                    <Option value="其他">其他</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="birthDate" label="出生日期">
                                <DatePicker style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="hireDate" label="入职日期">
                                <DatePicker style={{ width: '100%' }} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="status" label="状态">
                                <Select>
                                    <Option value="在职">在职</Option>
                                    <Option value="离职">离职</Option>
                                    <Option value="休假">休假</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="notes" label="备注">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Employees;
