//回款管理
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
    DatePicker,
    InputNumber,
    Card,
    Statistic,
    Row,
    Col
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, DollarOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;
const { Search } = Input;

const Payments: React.FC = () => {
    const [payments, setPayments] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [orders, setOrders] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingPayment, setEditingPayment] = useState<any>(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [form] = Form.useForm();
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [searchText, setSearchText] = useState('');
    const [filters, setFilters] = useState({ status: '', paymentMethod: '' });
    const [stats, setStats] = useState<any>({});

    useEffect(() => {
        fetchPayments();
        fetchCustomers();
        fetchStats();
    }, [pagination.current, pagination.pageSize, searchText, filters]);

    const fetchPayments = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.current,
                limit: pagination.pageSize,
                search: searchText,
                ...filters
            };
            const response = await api.get('/payments', { params });
            setPayments(response.data.payments);
            setPagination(prev => ({
                ...prev,
                total: response.data.pagination.total
            }));
        } catch (error: any) {
            message.error('获取回款记录失败');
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

    const fetchStats = async () => {
        try {
            const response = await api.get('/payments/stats/overview');
            setStats(response.data);
        } catch (error: any) {
            console.error('获取统计失败', error);
        }
    };

    const fetchOrdersAndContracts = async (customerId: string) => {
        try {
            const [ordersRes, contractsRes] = await Promise.all([
                api.get('/orders', { params: { customerId, limit: 100 } }),
                api.get('/contracts', { params: { customerId, limit: 100 } })
            ]);
            setOrders(ordersRes.data.orders || []);
            setContracts(contractsRes.data.contracts || []);
        } catch (error: any) {
            message.error('获取订单和合同失败');
        }
    };

    const handleAdd = () => {
        setEditingPayment(null);
        form.resetFields();
        setModalVisible(true);
    };

    const handleEdit = (record: any) => {
        setEditingPayment(record);
        form.setFieldsValue({
            ...record,
            paymentDate: record.paymentDate ? dayjs(record.paymentDate) : null,
            customerId: record.customerId?._id || record.customerId,
            orderId: record.orderId?._id || record.orderId,
            contractId: record.contractId?._id || record.contractId
        });
        if (record.customerId) {
            fetchOrdersAndContracts(record.customerId._id || record.customerId);
        }
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/payments/${id}`);
            message.success('删除成功');
            fetchPayments();
            fetchStats();
        } catch (error: any) {
            message.error('删除失败');
        }
    };

    const handleSubmit = async () => {
        try {
            const values = await form.validateFields();
            const data = {
                ...values,
                paymentDate: values.paymentDate ? values.paymentDate.toISOString() : new Date().toISOString()
            };

            if (editingPayment) {
                await api.put(`/payments/${editingPayment._id}`, data);
                message.success('更新成功');
            } else {
                await api.post('/payments', data);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchPayments();
            fetchStats();
        } catch (error: any) {
            message.error(editingPayment ? '更新失败' : '创建失败');
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) {
            message.warning('请选择要删除的回款记录');
            return;
        }
        try {
            await api.delete('/payments/batch/delete', { data: { ids: selectedRowKeys } });
            message.success(`成功删除 ${selectedRowKeys.length} 条回款记录`);
            setSelectedRowKeys([]);
            fetchPayments();
            fetchStats();
        } catch (error: any) {
            message.error('批量删除失败');
        }
    };

    const columns = [
        {
            title: '回款编号',
            dataIndex: 'paymentNumber',
            key: 'paymentNumber',
            width: 150
        },
        {
            title: '客户',
            dataIndex: ['customerId', 'name'],
            key: 'customer',
            width: 120,
            render: (_: any, record: any) => record.customerId?.name || record.customerName || '-'
        },
        {
            title: '回款金额',
            dataIndex: 'amount',
            key: 'amount',
            width: 120,
            render: (amount: number) => `¥${amount.toLocaleString()}`
        },
        {
            title: '回款日期',
            dataIndex: 'paymentDate',
            key: 'paymentDate',
            width: 120,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD')
        },
        {
            title: '支付方式',
            dataIndex: 'paymentMethod',
            key: 'paymentMethod',
            width: 120
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
                const colorMap: any = {
                    '待确认': 'orange',
                    '已确认': 'blue',
                    '已完成': 'green',
                    '已退款': 'red'
                };
                return <Tag color={colorMap[status]}>{status}</Tag>;
            }
        },
        {
            title: '关联订单',
            dataIndex: ['orderId', 'orderNumber'],
            key: 'order',
            width: 130,
            render: (_: any, record: any) => record.orderId?.orderNumber || '-'
        },
        {
            title: '关联合同',
            dataIndex: ['contractId', 'contractNumber'],
            key: 'contract',
            width: 130,
            render: (_: any, record: any) => record.contractId?.contractNumber || '-'
        },
        {
            title: '交易号',
            dataIndex: 'transactionNumber',
            key: 'transactionNumber',
            width: 150,
            ellipsis: true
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
                        title="确定要删除这条回款记录吗？"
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
                pill="Payments"
                pillIcon={<DollarOutlined />}
                title="回款管理"
                gradientSuffix="· Payment"
                subtitle="客户回款登记、对账与坏账跟踪。"
                accent="emerald"
            />

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="回款总额"
                            value={stats.totalAmount || 0}
                            precision={2}
                            prefix="¥"
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="回款笔数"
                            value={stats.total || 0}
                            suffix="笔"
                        />
                    </Card>
                </Col>
            </Row>

            <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增回款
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
                <LabeledFilterItem label="关键词：" minWidth={340}>
                    <Search
                        placeholder="搜索回款编号、客户或交易号"
                        allowClear
                        style={{ width: 280 }}
                        onSearch={value => {
                            setSearchText(value);
                            setPagination(prev => ({ ...prev, current: 1 }));
                        }}
                    />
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
                        <Option value="待确认">待确认</Option>
                        <Option value="已确认">已确认</Option>
                        <Option value="已完成">已完成</Option>
                        <Option value="已退款">已退款</Option>
                    </Select>
                </LabeledFilterItem>
                <LabeledFilterItem label="支付方式：" minWidth={230}>
                    <Select
                        placeholder="支付方式"
                        allowClear
                        style={{ width: 120 }}
                        onChange={value => {
                            setFilters(prev => ({ ...prev, paymentMethod: value || '' }));
                            setPagination(prev => ({ ...prev, current: 1 }));
                        }}
                    >
                        <Option value="现金">现金</Option>
                        <Option value="银行转账">银行转账</Option>
                        <Option value="支票">支票</Option>
                        <Option value="信用卡">信用卡</Option>
                        <Option value="支付宝">支付宝</Option>
                        <Option value="微信支付">微信支付</Option>
                    </Select>
                </LabeledFilterItem>
            </Space>

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={payments}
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
                title={editingPayment ? '编辑回款' : '新增回款'}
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
                            onChange={(value) => fetchOrdersAndContracts(value)}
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
                    <Form.Item name="orderId" label="关联订单">
                        <Select
                            showSearch
                            placeholder="选择订单（可选）"
                            allowClear
                            optionFilterProp="children"
                        >
                            {orders.map((order: any) => (
                                <Option key={order._id} value={order._id}>
                                    {order.orderNumber} - ¥{order.totalAmount}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                    <Form.Item name="contractId" label="关联合同">
                        <Select
                            showSearch
                            placeholder="选择合同（可选）"
                            allowClear
                            optionFilterProp="children"
                        >
                            {contracts.map((contract: any) => (
                                <Option key={contract._id} value={contract._id}>
                                    {contract.contractNumber} - {contract.title}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                    <Form.Item
                        name="amount"
                        label="回款金额"
                        rules={[{ required: true, message: '请输入回款金额' }]}
                    >
                        <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            precision={2}
                            placeholder="请输入回款金额"
                            prefix="¥"
                        />
                    </Form.Item>
                    <Form.Item
                        name="paymentDate"
                        label="回款日期"
                        rules={[{ required: true, message: '请选择回款日期' }]}
                    >
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item
                        name="paymentMethod"
                        label="支付方式"
                        rules={[{ required: true, message: '请选择支付方式' }]}
                    >
                        <Select placeholder="选择支付方式">
                            <Option value="现金">现金</Option>
                            <Option value="银行转账">银行转账</Option>
                            <Option value="支票">支票</Option>
                            <Option value="信用卡">信用卡</Option>
                            <Option value="支付宝">支付宝</Option>
                            <Option value="微信支付">微信支付</Option>
                            <Option value="其他">其他</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="status" label="状态">
                        <Select placeholder="选择状态">
                            <Option value="待确认">待确认</Option>
                            <Option value="已确认">已确认</Option>
                            <Option value="已完成">已完成</Option>
                            <Option value="已退款">已退款</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="bankAccount" label="银行账户">
                        <Input placeholder="请输入银行账户" />
                    </Form.Item>
                    <Form.Item name="transactionNumber" label="交易号">
                        <Input placeholder="请输入交易号" />
                    </Form.Item>
                    <Form.Item name="notes" label="备注">
                        <Input.TextArea rows={3} placeholder="请输入备注" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Payments;
