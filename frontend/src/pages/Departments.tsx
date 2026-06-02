//部门管理
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Input, Space, Modal, Form, Select, Tag, message,
    Popconfirm, TreeSelect
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ApartmentOutlined } from '@ant-design/icons';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;

interface Department {
    _id: string;
    name: string;
    code: string;
    parentId?: any;
    managerId?: any;
    managerName?: string;
    description?: string;
    level: number;
    employeeCount: number;
    status: string;
    createdAt: string;
}

const Departments: React.FC = () => {
    const [departments, setDepartments] = useState<Department[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
    const [form] = Form.useForm();
    const [searchText, setSearchText] = useState('');
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [statusFilter, setStatusFilter] = useState('');
    const [departmentTree, setDepartmentTree] = useState<any[]>([]);
    const [employees, setEmployees] = useState<any[]>([]);

    useEffect(() => {
        fetchDepartments();
        fetchDepartmentTree();
        fetchEmployees();
    }, [searchText, pagination.current, pagination.pageSize, statusFilter]);

    const fetchDepartments = async () => {
        setLoading(true);
        try {
            const response = await api.get('/departments', {
                params: {
                    page: pagination.current,
                    limit: pagination.pageSize,
                    search: searchText,
                    status: statusFilter
                }
            });
            setDepartments(response.data.departments);
            setPagination(prev => ({ ...prev, total: response.data.pagination.total }));
        } catch (error) {
            message.error('获取部门列表失败');
        }
        setLoading(false);
    };

    const fetchDepartmentTree = async () => {
        try {
            const response = await api.get('/departments/tree');
            setDepartmentTree(buildTreeSelectData(response.data.tree));
        } catch (error) {
            console.error('获取部门树失败', error);
        }
    };

    const fetchEmployees = async () => {
        try {
            const response = await api.get('/employees', { params: { limit: 1000, status: '在职' } });
            setEmployees(response.data.employees);
        } catch (error) {
            console.error('获取员工列表失败', error);
        }
    };

    const buildTreeSelectData = (tree: any[]): any[] => {
        return tree.map(node => ({
            title: node.name,
            value: node._id,
            children: node.children && node.children.length > 0 ? buildTreeSelectData(node.children) : undefined
        }));
    };

    const handleAdd = () => {
        setEditingDepartment(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: Department) => {
        setEditingDepartment(record);
        form.setFieldsValue({
            ...record,
            parentId: record.parentId?._id,
            managerId: record.managerId?._id
        });
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/departments/${id}`);
            message.success('删除成功');
            fetchDepartments();
            fetchDepartmentTree();
        } catch (error: any) {
            message.error(error.response?.data?.message || '删除失败');
        }
    };

    const handleBatchDelete = async () => {
        try {
            await api.delete('/departments/batch/delete', {
                data: { ids: selectedRowKeys }
            });
            message.success('批量删除成功');
            setSelectedRowKeys([]);
            fetchDepartments();
            fetchDepartmentTree();
        } catch (error: any) {
            message.error(error.response?.data?.message || '批量删除失败');
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();

            if (editingDepartment) {
                await api.put(`/departments/${editingDepartment._id}`, values);
                message.success('更新成功');
            } else {
                await api.post('/departments', values);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchDepartments();
            fetchDepartmentTree();
        } catch (error: any) {
            message.error(error.response?.data?.message || '操作失败');
        }
    };

    const columns = [
        {
            title: '部门名称',
            dataIndex: 'name',
            key: 'name',
            width: 200
        },
        {
            title: '部门编码',
            dataIndex: 'code',
            key: 'code',
            width: 150
        },
        {
            title: '上级部门',
            dataIndex: ['parentId', 'name'],
            key: 'parentName',
            width: 150,
            render: (text: string) => text || '-'
        },
        {
            title: '部门经理',
            dataIndex: 'managerName',
            key: 'managerName',
            width: 120,
            render: (text: string) => text || '-'
        },
        {
            title: '员工数量',
            dataIndex: 'employeeCount',
            key: 'employeeCount',
            width: 100
        },
        {
            title: '层级',
            dataIndex: 'level',
            key: 'level',
            width: 80
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => (
                <Tag color={status === '正常' ? 'green' : 'red'}>{status}</Tag>
            )
        },
        {
            title: '描述',
            dataIndex: 'description',
            key: 'description',
            width: 200,
            ellipsis: true
        },
        {
            title: '操作',
            key: 'action',
            fixed: 'right' as const,
            width: 150,
            render: (_: any, record: Department) => (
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
                pill="Departments"
                pillIcon={<ApartmentOutlined />}
                title="部门管理"
                gradientSuffix="· Department"
                subtitle="组织架构、层级关系与负责人维护。"
                accent="cyan"
            />
            <Space style={{ marginBottom: 16 }} wrap>
                <LabeledFilterItem label="关键词：" minWidth={310}>
                    <Input
                        placeholder="搜索部门名称或编码"
                        prefix={<SearchOutlined />}
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        style={{ width: 250 }}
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
                        <Option value="正常">正常</Option>
                        <Option value="停用">停用</Option>
                    </Select>
                </LabeledFilterItem>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增部门
                </Button>
                {selectedRowKeys.length > 0 && (
                    <Popconfirm
                        title={`确定要删除选中的 ${selectedRowKeys.length} 个部门吗？`}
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
                dataSource={departments}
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
                scroll={{ x: 1200 }}
            />

            <Modal
                title={editingDepartment ? '编辑部门' : '新增部门'}
                open={modalVisible}
                onOk={handleSubmit}
                onCancel={() => setModalVisible(false)}
                width={600}
                okText="确定"
                cancelText="取消"
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="name"
                        label="部门名称"
                        rules={[{ required: true, message: '请输入部门名称' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item
                        name="code"
                        label="部门编码"
                        rules={[{ required: true, message: '请输入部门编码' }]}
                    >
                        <Input />
                    </Form.Item>
                    <Form.Item name="parentId" label="上级部门">
                        <TreeSelect
                            placeholder="请选择上级部门"
                            treeData={departmentTree}
                            allowClear
                        />
                    </Form.Item>
                    <Form.Item name="managerId" label="部门经理">
                        <Select
                            placeholder="请选择部门经理"
                            allowClear
                            showSearch
                            optionFilterProp="children"
                        >
                            {employees.map(emp => (
                                <Option key={emp._id} value={emp._id}>
                                    {emp.name} - {emp.employeeNumber}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                    <Form.Item name="level" label="层级" initialValue={1}>
                        <Select>
                            <Option value={1}>一级</Option>
                            <Option value={2}>二级</Option>
                            <Option value={3}>三级</Option>
                            <Option value={4}>四级</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="status" label="状态" initialValue="正常">
                        <Select>
                            <Option value="正常">正常</Option>
                            <Option value="停用">停用</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="description" label="描述">
                        <Input.TextArea rows={3} />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Departments;
