//跟进记录
import React, { useEffect, useState } from 'react';
import {
    Table,
    Button,
    Input,
    Space,
    Modal,
    Form,
    Select,
    Tag,
    message,
    Popconfirm,
    DatePicker
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, MessageOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;
const { Search } = Input;
const { TextArea } = Input;

const FollowUps: React.FC = () => {
    const [followUps, setFollowUps] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingFollowUp, setEditingFollowUp] = useState<any>(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [form] = Form.useForm();
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [searchText, setSearchText] = useState('');
    const [filters, setFilters] = useState({ type: '', status: '' });

    useEffect(() => {
        fetchFollowUps();
        fetchCustomers();
    }, [pagination.current, pagination.pageSize, searchText, filters]);

    const fetchFollowUps = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.current,
                limit: pagination.pageSize,
                search: searchText,
                ...filters
            };
            const response = await api.get('/follow-ups', { params });
            setFollowUps(response.data.followUps);
            setPagination(prev => ({
                ...prev,
                total: response.data.pagination.total
            }));
        } catch (error: any) {
            message.error('获取跟进记录失败');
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

    const fetchContacts = async (customerId: string) => {
        try {
            const response = await api.get('/contacts', { params: { customerId, limit: 100 } });
            setContacts(response.data.contacts);
        } catch (error: any) {
            message.error('获取联系人列表失败');
        }
    };

    const handleAdd = () => {
        setEditingFollowUp(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: any) => {
        setEditingFollowUp(record);
        form.setFieldsValue({
            ...record,
            followUpDate: record.followUpDate ? dayjs(record.followUpDate) : null,
            nextFollowUpDate: record.nextFollowUpDate ? dayjs(record.nextFollowUpDate) : null
        });
        if (record.customerId) {
            fetchContacts(record.customerId._id || record.customerId);
        }
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/follow-ups/${id}`);
            message.success('删除成功');
            fetchFollowUps();
        } catch (error: any) {
            message.error('删除失败');
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            const data = {
                ...values,
                followUpDate: values.followUpDate ? values.followUpDate.toISOString() : new Date().toISOString(),
                nextFollowUpDate: values.nextFollowUpDate ? values.nextFollowUpDate.toISOString() : null
            };

            if (editingFollowUp) {
                await api.put(`/follow-ups/${editingFollowUp._id}`, data);
                message.success('更新成功');
            } else {
                await api.post('/follow-ups', data);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchFollowUps();
        } catch (error: any) {
            message.error(editingFollowUp ? '更新失败' : '创建失败');
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) {
            message.warning('请选择要删除的跟进记录');
            return;
        }
        try {
            await api.delete('/follow-ups/batch/delete', { data: { ids: selectedRowKeys } });
            message.success(`成功删除 ${selectedRowKeys.length} 条跟进记录`);
            setSelectedRowKeys([]);
            fetchFollowUps();
        } catch (error: any) {
            message.error('批量删除失败');
        }
    };

    const columns = [
        {
            title: '客户',
            dataIndex: ['customerId', 'name'],
            key: 'customer',
            width: 120,
            render: (_: any, record: any) => record.customerId?.name || record.customerName || '-'
        },
        {
            title: '跟进主题',
            dataIndex: 'subject',
            key: 'subject',
            width: 150
        },
        {
            title: '跟进类型',
            dataIndex: 'type',
            key: 'type',
            width: 100,
            render: (type: string) => {
                const colorMap: any = {
                    '电话': 'blue',
                    '邮件': 'green',
                    '拜访': 'orange',
                    '会议': 'purple',
                    '其他': 'default'
                };
                return <Tag color={colorMap[type]}>{type}</Tag>;
            }
        },
        {
            title: '跟进内容',
            dataIndex: 'content',
            key: 'content',
            width: 200,
            ellipsis: true
        },
        {
            title: '跟进时间',
            dataIndex: 'followUpDate',
            key: 'followUpDate',
            width: 150,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
        },
        {
            title: '下次跟进',
            dataIndex: 'nextFollowUpDate',
            key: 'nextFollowUpDate',
            width: 120,
            render: (date: string) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
                const colorMap: any = {
                    '已完成': 'success',
                    '进行中': 'processing',
                    '已取消': 'default'
                };
                return <Tag color={colorMap[status]}>{status}</Tag>;
            }
        },
        {
            title: '结果',
            dataIndex: 'result',
            key: 'result',
            width: 100,
            render: (result: string) => {
                const colorMap: any = {
                    '成功': 'green',
                    '失败': 'red',
                    '待定': 'orange'
                };
                return <Tag color={colorMap[result]}>{result}</Tag>;
            }
        },
        {
            title: '跟进人',
            dataIndex: ['userId', 'name'],
            key: 'user',
            width: 100,
            render: (_: any, record: any) => record.userId?.name || record.userName || '-'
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
                        title="确定要删除这条跟进记录吗？"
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
                pill="Follow-ups"
                pillIcon={<MessageOutlined />}
                title="跟进记录"
                gradientSuffix="· Follow-up"
                subtitle="客户拜访、电话、邮件等触达记录全留存。"
                accent="rose"
            />

            <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增跟进记录
                </Button>
                <Popconfirm
                    title={`确定要删除选中的 ${selectedRowKeys.length} 条记录吗？`}
                    onConfirm={handleBatchDelete}
                    disabled={selectedRowKeys.length === 0}
                    okText="确定"
                    cancelText="取消"
                >
                    <Button danger disabled={selectedRowKeys.length === 0}>
                        批量删除 ({selectedRowKeys.length})
                    </Button>
                </Popconfirm>
                <LabeledFilterItem label="关键词：" minWidth={320}>
                    <Search
                        placeholder="搜索主题、内容或客户"
                        allowClear
                        style={{ width: 250 }}
                        onSearch={value => {
                            setSearchText(value);
                            setPagination(prev => ({ ...prev, current: 1 }));
                        }}
                    />
                </LabeledFilterItem>
                <LabeledFilterItem label="跟进类型：" minWidth={220}>
                    <Select
                        placeholder="跟进类型"
                        allowClear
                        style={{ width: 120 }}
                        onChange={value => {
                            setFilters(prev => ({ ...prev, type: value || '' }));
                            setPagination(prev => ({ ...prev, current: 1 }));
                        }}
                    >
                        <Option value="电话">电话</Option>
                        <Option value="邮件">邮件</Option>
                        <Option value="拜访">拜访</Option>
                        <Option value="会议">会议</Option>
                        <Option value="其他">其他</Option>
                    </Select>
                </LabeledFilterItem>
                <LabeledFilterItem label="状态：" minWidth={200}>
                    <Select
                        placeholder="状态"
                        allowClear
                        style={{ width: 120 }}
                        onChange={value => {
                            setFilters(prev => ({ ...prev, status: value || '' }));
                            setPagination(prev => ({ ...prev, current: 1 }));
                        }}
                    >
                        <Option value="已完成">已完成</Option>
                        <Option value="进行中">进行中</Option>
                        <Option value="已取消">已取消</Option>
                    </Select>
                </LabeledFilterItem>
            </Space>

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={followUps}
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
                scroll={{ x: 1600 }}
            />

            <Modal
                title={editingFollowUp ? '编辑跟进记录' : '新增跟进记录'}
                open={modalVisible}
                onOk={handleSubmit}
                onCancel={() => setModalVisible(false)}
                width={700}
            >
                <Form form={form} layout="vertical">
                    <Form.Item
                        name="customerId"
                        label="客户"
                        rules={[{ required: true, message: '请选择客户' }]}
                    >
                        <Select
                            showSearch
                            placeholder="选择客户"
                            optionFilterProp="children"
                            onChange={(value) => fetchContacts(value)}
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
                    <Form.Item name="contactId" label="联系人">
                        <Select
                            showSearch
                            placeholder="选择联系人（可选）"
                            allowClear
                            optionFilterProp="children"
                        >
                            {contacts.map((contact: any) => (
                                <Option key={contact._id} value={contact._id}>
                                    {contact.name} - {contact.position}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                    <Form.Item
                        name="type"
                        label="跟进类型"
                        rules={[{ required: true, message: '请选择跟进类型' }]}
                    >
                        <Select placeholder="选择跟进类型">
                            <Option value="电话">电话</Option>
                            <Option value="邮件">邮件</Option>
                            <Option value="拜访">拜访</Option>
                            <Option value="会议">会议</Option>
                            <Option value="其他">其他</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item
                        name="subject"
                        label="跟进主题"
                        rules={[{ required: true, message: '请输入跟进主题' }]}
                    >
                        <Input placeholder="请输入跟进主题" />
                    </Form.Item>
                    <Form.Item
                        name="content"
                        label="跟进内容"
                        rules={[{ required: true, message: '请输入跟进内容' }]}
                    >
                        <TextArea rows={4} placeholder="请输入跟进内容" />
                    </Form.Item>
                    <Form.Item name="followUpDate" label="跟进时间">
                        <DatePicker showTime style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="nextFollowUpDate" label="下次跟进时间">
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="status" label="状态">
                        <Select placeholder="选择状态">
                            <Option value="已完成">已完成</Option>
                            <Option value="进行中">进行中</Option>
                            <Option value="已取消">已取消</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="result" label="跟进结果">
                        <Select placeholder="选择跟进结果">
                            <Option value="成功">成功</Option>
                            <Option value="失败">失败</Option>
                            <Option value="待定">待定</Option>
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default FollowUps;
