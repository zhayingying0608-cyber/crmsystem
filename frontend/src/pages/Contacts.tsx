//联系人管理
import React, { useEffect, useState } from 'react';
import {
    Table,
    Button,
    Input,
    Space,
    Form,
    Select,
    Tag,
    message,
    Popconfirm,
    DatePicker,
    Radio
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ContactsOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import StandardFormModal from '../components/Forms/StandardFormModal';

const { Option } = Select;
const { Search } = Input;

const Contacts: React.FC = () => {
    const [contacts, setContacts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingContact, setEditingContact] = useState<any>(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [form] = Form.useForm();
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        fetchContacts();
        fetchCustomers();
    }, [pagination.current, pagination.pageSize, searchText]);

    const fetchContacts = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.current,
                limit: pagination.pageSize,
                search: searchText
            };
            const response = await api.get('/contacts', { params });
            setContacts(response.data.contacts);
            setPagination(prev => ({
                ...prev,
                total: response.data.pagination.total
            }));
        } catch (error: any) {
            message.error('获取联系人列表失败');
        } finally {
            setLoading(false);
        }
    };

    const fetchCustomers = async () => {
        try {
            const response = await api.get('/customers', { params: { limit: 1000 } });
            setCustomers(response.data.customers);
        } catch (error: any) {
            message.error('获取客户列表失败');
        }
    };

    const handleAdd = () => {
        setEditingContact(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: any) => {
        setEditingContact(record);
        form.setFieldsValue({
            ...record,
            birthday: record.birthday ? dayjs(record.birthday) : null
        });
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/contacts/${id}`);
            message.success('删除成功');
            fetchContacts();
        } catch (error: any) {
            message.error('删除失败');
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            const data = {
                ...values,
                birthday: values.birthday ? values.birthday.toISOString() : null
            };

            if (editingContact) {
                await api.put(`/contacts/${editingContact._id}`, data);
                message.success('更新成功');
            } else {
                await api.post('/contacts', data);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchContacts();
        } catch (error: any) {
            message.error(editingContact ? '更新失败' : '创建失败');
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) {
            message.warning('请选择要删除的联系人');
            return;
        }
        try {
            await api.delete('/contacts/batch/delete', { data: { ids: selectedRowKeys } });
            message.success(`成功删除 ${selectedRowKeys.length} 个联系人`);
            setSelectedRowKeys([]);
            fetchContacts();
        } catch (error: any) {
            message.error('批量删除失败');
        }
    };

    const columns = [
        {
            title: '姓名',
            dataIndex: 'name',
            key: 'name',
            width: 100
        },
        {
            title: '所属客户',
            dataIndex: ['customerId', 'name'],
            key: 'customer',
            width: 150,
            render: (_: any, record: any) => record.customerId?.name || '-'
        },
        {
            title: '职位',
            dataIndex: 'position',
            key: 'position',
            width: 120
        },
        {
            title: '部门',
            dataIndex: 'department',
            key: 'department',
            width: 120
        },
        {
            title: '电话',
            dataIndex: 'phone',
            key: 'phone',
            width: 130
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
            title: '主要联系人',
            dataIndex: 'isPrimary',
            key: 'isPrimary',
            width: 100,
            render: (isPrimary: boolean) => (
                <Tag color={isPrimary ? 'green' : 'default'}>
                    {isPrimary ? '是' : '否'}
                </Tag>
            )
        },
        {
            title: '创建时间',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 150,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD')
        },
        {
            title: '操作',
            key: 'action',
            width: 150,
            fixed: 'right' as const,
            render: (_: any, record: any) => (
                <Space size="small">
                    <Button
                        type="link"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                    >
                        编辑
                    </Button>
                    <Popconfirm
                        title="确定要删除这个联系人吗？"
                        onConfirm={() => handleDelete(record._id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button type="link" danger size="small" icon={<DeleteOutlined />}>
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
                pill="Contacts"
                pillIcon={<ContactsOutlined />}
                title="联系人管理"
                gradientSuffix="· Contact"
                subtitle="客户方关键决策人与日常对接人档案。"
                accent="indigo"
            />

            <Space style={{ marginBottom: 16 }}>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增联系人
                </Button>
                <Popconfirm
                    title={`确定要删除选中的 ${selectedRowKeys.length} 个联系人吗？`}
                    onConfirm={handleBatchDelete}
                    disabled={selectedRowKeys.length === 0}
                    okText="确定"
                    cancelText="取消"
                >
                    <Button danger disabled={selectedRowKeys.length === 0}>
                        批量删除 ({selectedRowKeys.length})
                    </Button>
                </Popconfirm>
                <Search
                    placeholder="搜索姓名、电话或邮箱"
                    allowClear
                    style={{ width: 300 }}
                    onSearch={value => {
                        setSearchText(value);
                        setPagination(prev => ({ ...prev, current: 1 }));
                    }}
                />
            </Space>

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={contacts}
                rowKey="_id"
                loading={loading}
                pagination={{
                    ...pagination,
                    showSizeChanger: true,
                    showQuickJumper: true,
                    showTotal: (total) => `共 ${total} 条`,
                    onChange: (page, pageSize) => {
                        setPagination(prev => ({ ...prev, current: page, pageSize }));
                    }
                }}
                scroll={{ x: 1400 }}
            />

            <StandardFormModal
                title={editingContact ? '编辑联系人' : '新增联系人'}
                subtitle="统一联系人表单结构，先选所属客户，再补充身份与联系方式。"
                open={modalVisible}
                onOk={handleSubmit}
                onCancel={() => setModalVisible(false)}
                width={600}
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="customerId"
                        label="所属客户"
                        rules={[{ required: true, message: '请选择所属客户' }]}
                    >
                        <Select
                            showSearch
                            placeholder="选择客户"
                            optionFilterProp="children"
                            filterOption={(input, option: any) =>
                                option.children.toLowerCase().indexOf(input.toLowerCase()) >= 0
                            }
                        >
                            {customers.map((customer: any) => (
                                <Option key={customer._id} value={customer._id}>
                                    {customer.name} - {customer.company}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                    <Form.Item
                        name="name"
                        label="姓名"
                        rules={[{ required: true, message: '请输入姓名' }]}
                    >
                        <Input placeholder="请输入姓名" />
                    </Form.Item>
                    <Form.Item name="position" label="职位">
                        <Input placeholder="请输入职位" />
                    </Form.Item>
                    <Form.Item name="department" label="部门">
                        <Input placeholder="请输入部门" />
                    </Form.Item>
                    <Form.Item
                        name="phone"
                        label="电话"
                        rules={[{ required: true, message: '请输入电话' }]}
                    >
                        <Input placeholder="请输入电话" />
                    </Form.Item>
                    <Form.Item name="email" label="邮箱">
                        <Input placeholder="请输入邮箱" />
                    </Form.Item>
                    <Form.Item name="wechat" label="微信">
                        <Input placeholder="请输入微信号" />
                    </Form.Item>
                    <Form.Item name="qq" label="QQ">
                        <Input placeholder="请输入QQ号" />
                    </Form.Item>
                    <Form.Item name="gender" label="性别">
                        <Radio.Group>
                            <Radio value="男">男</Radio>
                            <Radio value="女">女</Radio>
                            <Radio value="其他">其他</Radio>
                        </Radio.Group>
                    </Form.Item>
                    <Form.Item name="birthday" label="生日">
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="isPrimary" label="主要联系人" valuePropName="checked">
                        <Radio.Group>
                            <Radio value={true}>是</Radio>
                            <Radio value={false}>否</Radio>
                        </Radio.Group>
                    </Form.Item>
                    <Form.Item name="notes" label="备注">
                        <Input.TextArea rows={3} placeholder="请输入备注" />
                    </Form.Item>
                </Form>
            </StandardFormModal>
        </div>
    );
};

export default Contacts;
