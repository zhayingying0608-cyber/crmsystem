//角色管理
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Input, Space, Modal, Form, Select, Tag, message,
    Popconfirm, Checkbox, Card, Row, Col
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;

interface Role {
    _id: string;
    name: string;
    code: string;
    description?: string;
    permissions: Array<{
        module: string;
        actions: string[];
    }>;
    level: number;
    status: string;
    isSystem: boolean;
    createdAt: string;
}

const Roles: React.FC = () => {
    const [roles, setRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [form] = Form.useForm();
    const [searchText, setSearchText] = useState('');
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [statusFilter, setStatusFilter] = useState('');

    const modules = [
        { key: 'customer', name: '客户管理' },
        { key: 'order', name: '订单管理' },
        { key: 'product', name: '产品管理' },
        { key: 'contract', name: '合同管理' },
        { key: 'payment', name: '回款管理' },
        { key: 'invoice', name: '发票管理' },
        { key: 'contact', name: '联系人管理' },
        { key: 'followup', name: '跟进记录' },
        { key: 'opportunity', name: '销售机会' },
        { key: 'task', name: '任务管理' },
        { key: 'inventory', name: '库存管理' },
        { key: 'employee', name: '员工管理' },
        { key: 'department', name: '部门管理' },
        { key: 'role', name: '角色管理' },
        { key: 'analytics', name: '数据分析' }
    ];

    const actions = [
        { key: 'view', name: '查看' },
        { key: 'create', name: '创建' },
        { key: 'edit', name: '编辑' },
        { key: 'delete', name: '删除' },
        { key: 'export', name: '导出' },
        { key: 'import', name: '导入' }
    ];

    useEffect(() => {
        fetchRoles();
    }, [searchText, pagination.current, pagination.pageSize, statusFilter]);

    const fetchRoles = async () => {
        setLoading(true);
        try {
            const response = await api.get('/roles', {
                params: {
                    page: pagination.current,
                    limit: pagination.pageSize,
                    search: searchText,
                    status: statusFilter
                }
            });
            setRoles(response.data.roles);
            setPagination(prev => ({ ...prev, total: response.data.pagination.total }));
        } catch (error) {
            message.error('获取角色列表失败');
        }
        setLoading(false);
    };

    const handleAdd = () => {
        setEditingRole(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: Role) => {
        setEditingRole(record);
        const permissionsMap: any = {};
        record.permissions.forEach(p => {
            permissionsMap[p.module] = p.actions;
        });
        form.setFieldsValue({
            ...record,
            permissions: permissionsMap
        });
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/roles/${id}`);
            message.success('删除成功');
            fetchRoles();
        } catch (error: any) {
            message.error(error.response?.data?.message || '删除失败');
        }
    };

    const handleBatchDelete = async () => {
        try {
            await api.delete('/roles/batch/delete', {
                data: { ids: selectedRowKeys }
            });
            message.success('批量删除成功');
            setSelectedRowKeys([]);
            fetchRoles();
        } catch (error: any) {
            message.error(error.response?.data?.message || '批量删除失败');
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();

            // 转换权限格式
            const permissions = Object.keys(values.permissions || {}).map(module => ({
                module,
                actions: values.permissions[module] || []
            })).filter(p => p.actions.length > 0);

            const data = {
                name: values.name,
                code: values.code,
                description: values.description,
                level: values.level,
                status: values.status,
                permissions
            };

            if (editingRole) {
                await api.put(`/roles/${editingRole._id}`, data);
                message.success('更新成功');
            } else {
                await api.post('/roles', data);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchRoles();
        } catch (error: any) {
            message.error(error.response?.data?.message || '操作失败');
        }
    };

    const columns = [
        {
            title: '角色名称',
            dataIndex: 'name',
            key: 'name',
            width: 150
        },
        {
            title: '角色编码',
            dataIndex: 'code',
            key: 'code',
            width: 150
        },
        {
            title: '等级',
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
                <Tag color={status === '启用' ? 'green' : 'red'}>{status}</Tag>
            )
        },
        {
            title: '系统角色',
            dataIndex: 'isSystem',
            key: 'isSystem',
            width: 100,
            render: (isSystem: boolean) => (
                <Tag color={isSystem ? 'blue' : 'default'}>{isSystem ? '是' : '否'}</Tag>
            )
        },
        {
            title: '权限模块数',
            key: 'permissionCount',
            width: 120,
            render: (_: any, record: Role) => record.permissions.length
        },
        {
            title: '描述',
            dataIndex: 'description',
            key: 'description',
            ellipsis: true
        },
        {
            title: '操作',
            key: 'action',
            fixed: 'right' as const,
            width: 150,
            render: (_: any, record: Role) => (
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
                        disabled={record.isSystem}
                    >
                        <Button
                            type="link"
                            danger
                            icon={<DeleteOutlined />}
                            disabled={record.isSystem}
                        >
                            删除
                        </Button>
                    </Popconfirm>
                </Space>
            )
        }
    ];

    const rowSelection = {
        selectedRowKeys,
        onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
        getCheckboxProps: (record: Role) => ({
            disabled: record.isSystem
        })
    };

    return (
        <div>
            <PageHeader
                pill="Roles"
                pillIcon={<SafetyCertificateOutlined />}
                title="角色管理"
                gradientSuffix="· Role"
                subtitle="系统角色定义、权限矩阵与层级配置。"
                accent="violet"
            />
            <Space style={{ marginBottom: 16 }} wrap>
                <LabeledFilterItem label="关键词：" minWidth={310}>
                    <Input
                        placeholder="搜索角色名称或编码"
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
                        <Option value="启用">启用</Option>
                        <Option value="停用">停用</Option>
                    </Select>
                </LabeledFilterItem>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增角色
                </Button>
                {selectedRowKeys.length > 0 && (
                    <Popconfirm
                        title={`确定要删除选中的 ${selectedRowKeys.length} 个角色吗？`}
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
                dataSource={roles}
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
                title={editingRole ? '编辑角色' : '新增角色'}
                open={modalVisible}
                onOk={handleSubmit}
                onCancel={() => setModalVisible(false)}
                width={900}
                okText="确定"
                cancelText="取消"
            >
                <Form form={form} layout="vertical">
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item
                                name="name"
                                label="角色名称"
                                rules={[{ required: true, message: '请输入角色名称' }]}
                            >
                                <Input />
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item
                                name="code"
                                label="角色编码"
                                rules={[{ required: true, message: '请输入角色编码' }]}
                            >
                                <Input disabled={editingRole?.isSystem} />
                            </Form.Item>
                        </Col>
                    </Row>
                    <Row gutter={16}>
                        <Col span={12}>
                            <Form.Item name="level" label="等级" initialValue={1}>
                                <Select>
                                    <Option value={1}>一级</Option>
                                    <Option value={2}>二级</Option>
                                    <Option value={3}>三级</Option>
                                    <Option value={4}>四级</Option>
                                    <Option value={5}>五级</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                        <Col span={12}>
                            <Form.Item name="status" label="状态" initialValue="启用">
                                <Select>
                                    <Option value="启用">启用</Option>
                                    <Option value="停用">停用</Option>
                                </Select>
                            </Form.Item>
                        </Col>
                    </Row>
                    <Form.Item name="description" label="描述">
                        <Input.TextArea rows={2} />
                    </Form.Item>

                    <div style={{ marginTop: 16 }}>
                        <h4>权限配置</h4>
                        <Card>
                            {modules.map(module => (
                                <div key={module.key} style={{ marginBottom: 16 }}>
                                    <div style={{ fontWeight: 'bold', marginBottom: 8 }}>
                                        {module.name}
                                    </div>
                                    <Form.Item
                                        name={['permissions', module.key]}
                                        style={{ marginBottom: 0 }}
                                    >
                                        <Checkbox.Group>
                                            <Row>
                                                {actions.map(action => (
                                                    <Col span={6} key={action.key}>
                                                        <Checkbox value={action.key}>
                                                            {action.name}
                                                        </Checkbox>
                                                    </Col>
                                                ))}
                                            </Row>
                                        </Checkbox.Group>
                                    </Form.Item>
                                </div>
                            ))}
                        </Card>
                    </div>
                </Form>
            </Modal>
        </div>
    );
};

export default Roles;
