//发票管理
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
import { PlusOutlined, EditOutlined, DeleteOutlined, FileTextOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;
const { Search } = Input;

const Invoices: React.FC = () => {
    const [invoices, setInvoices] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [orders, setOrders] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<any>(null);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [form] = Form.useForm();
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [searchText, setSearchText] = useState('');
    const [filters, setFilters] = useState({ status: '', type: '' });
    const [stats, setStats] = useState<any>({});

    useEffect(() => {
        fetchInvoices();
        fetchCustomers();
        fetchStats();
    }, [pagination.current, pagination.pageSize, searchText, filters]);

    const fetchInvoices = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.current,
                limit: pagination.pageSize,
                search: searchText,
                ...filters
            };
            const response = await api.get('/invoices', { params });
            setInvoices(response.data.invoices);
            setPagination(prev => ({
                ...prev,
                total: response.data.pagination.total
            }));
        } catch (error: any) {
            message.error('获取发票列表失败');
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
            const response = await api.get('/invoices/stats/overview');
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
        setEditingInvoice(null);
        form.resetFields();
        form.setFieldsValue({ taxRate: 0.13 });
        setModalVisible(true);
    };

    const handleEdit = (record: any) => {
        setEditingInvoice(record);
        form.setFieldsValue({
            ...record,
            issueDate: record.issueDate ? dayjs(record.issueDate) : null,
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
            await api.delete(`/invoices/${id}`);
            message.success('删除成功');
            fetchInvoices();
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
                issueDate: values.issueDate ? values.issueDate.toISOString() : new Date().toISOString()
            };

            if (editingInvoice) {
                await api.put(`/invoices/${editingInvoice._id}`, data);
                message.success('更新成功');
            } else {
                await api.post('/invoices', data);
                message.success('创建成功');
            }
            setModalVisible(false);
            fetchInvoices();
            fetchStats();
        } catch (error: any) {
            message.error(editingInvoice ? '更新失败' : '创建失败');
        }
    };

    const handleBatchDelete = async () => {
        if (selectedRowKeys.length === 0) {
            message.warning('请选择要删除的发票');
            return;
        }
        try {
            await api.delete('/invoices/batch/delete', { data: { ids: selectedRowKeys } });
            message.success(`成功删除 ${selectedRowKeys.length} 张发票`);
            setSelectedRowKeys([]);
            fetchInvoices();
            fetchStats();
        } catch (error: any) {
            message.error('批量删除失败');
        }
    };

    const columns = [
        {
            title: '发票编号',
            dataIndex: 'invoiceNumber',
            key: 'invoiceNumber',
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
            title: '发票类型',
            dataIndex: 'type',
            key: 'type',
            width: 140,
            render: (type: string) => {
                const colorMap: any = {
                    '增值税专用发票': 'blue',
                    '增值税普通发票': 'green',
                    '电子发票': 'orange',
                    '其他': 'default'
                };
                return <Tag color={colorMap[type]}>{type}</Tag>;
            }
        },
        {
            title: '金额',
            dataIndex: 'amount',
            key: 'amount',
            width: 120,
            render: (amount: number) => `¥${amount.toLocaleString()}`
        },
        {
            title: '税额',
            dataIndex: 'taxAmount',
            key: 'taxAmount',
            width: 100,
            render: (taxAmount: number) => `¥${(taxAmount || 0).toLocaleString()}`
        },
        {
            title: '价税合计',
            dataIndex: 'totalAmount',
            key: 'totalAmount',
            width: 120,
            render: (totalAmount: number) => `¥${(totalAmount || 0).toLocaleString()}`
        },
        {
            title: '开票日期',
            dataIndex: 'issueDate',
            key: 'issueDate',
            width: 120,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD')
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
                const colorMap: any = {
                    '待开具': 'orange',
                    '已开具': 'blue',
                    '已发送': 'green',
                    '已作废': 'red'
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
                        title="确定要删除这张发票吗？"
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
                pill="Invoices"
                pillIcon={<FileTextOutlined />}
                title="发票管理"
                gradientSuffix="· Invoice"
                subtitle="销售发票开具、登记、归档与对账。"
                accent="blue"
            />

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="发票总额"
                            value={stats.totalAmount || 0}
                            precision={2}
                            prefix="¥"
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="发票数量"
                            value={stats.total || 0}
                            suffix="张"
                        />
                    </Card>
                </Col>
            </Row>

            <Space style={{ marginBottom: 16 }} wrap>
                <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                    新增发票
                </Button>
                <Popconfirm
                    title={`确定要删除选中的 ${selectedRowKeys.length} 张发票吗？`}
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
                        placeholder="搜索发票编号或客户"
                        allowClear
                        style={{ width: 250 }}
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
                        <Option value="待开具">待开具</Option>
                        <Option value="已开具">已开具</Option>
                        <Option value="已发送">已发送</Option>
                        <Option value="已作废">已作废</Option>
                    </Select>
                </LabeledFilterItem>
                <LabeledFilterItem label="发票类型：" minWidth={250}>
                    <Select
                        placeholder="发票类型"
                        allowClear
                        style={{ width: 150 }}
                        onChange={value => {
                            setFilters(prev => ({ ...prev, type: value || '' }));
                            setPagination(prev => ({ ...prev, current: 1 }));
                        }}
                    >
                        <Option value="增值税专用发票">增值税专用发票</Option>
                        <Option value="增值税普通发票">增值税普通发票</Option>
                        <Option value="电子发票">电子发票</Option>
                        <Option value="其他">其他</Option>
                    </Select>
                </LabeledFilterItem>
            </Space>

            <Table
                rowSelection={rowSelection}
                columns={columns}
                dataSource={invoices}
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
                scroll={{ x: 1700 }}
            />

            <Modal
                title={editingInvoice ? '编辑发票' : '新增发票'}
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
                        name="type"
                        label="发票类型"
                        rules={[{ required: true, message: '请选择发票类型' }]}
                    >
                        <Select placeholder="选择发票类型">
                            <Option value="增值税专用发票">增值税专用发票</Option>
                            <Option value="增值税普通发票">增值税普通发票</Option>
                            <Option value="电子发票">电子发票</Option>
                            <Option value="其他">其他</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item
                        name="amount"
                        label="金额（不含税）"
                        rules={[{ required: true, message: '请输入金额' }]}
                    >
                        <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            precision={2}
                            placeholder="请输入金额"
                            prefix="¥"
                        />
                    </Form.Item>
                    <Form.Item
                        name="taxRate"
                        label="税率"
                        rules={[{ required: true, message: '请输入税率' }]}
                    >
                        <InputNumber
                            style={{ width: '100%' }}
                            min={0}
                            max={1}
                            step={0.01}
                            precision={2}
                            placeholder="请输入税率（如0.13）"
                        />
                    </Form.Item>
                    <Form.Item
                        name="issueDate"
                        label="开票日期"
                        rules={[{ required: true, message: '请选择开票日期' }]}
                    >
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item name="status" label="状态">
                        <Select placeholder="选择状态">
                            <Option value="待开具">待开具</Option>
                            <Option value="已开具">已开具</Option>
                            <Option value="已发送">已发送</Option>
                            <Option value="已作废">已作废</Option>
                        </Select>
                    </Form.Item>
                    <Form.Item name="notes" label="备注">
                        <Input.TextArea rows={3} placeholder="请输入备注" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Invoices;
