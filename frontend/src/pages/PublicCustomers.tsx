//公海客户
import React, { useEffect, useState } from 'react';
import {
    Table,
    Button,
    Input,
    Space,
    Select,
    Tag,
    message,
    Popconfirm,
    Card,
    Statistic,
    Row,
    Col
} from 'antd';
import { UserAddOutlined, ReloadOutlined, GlobalOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;
const { Search } = Input;

const PublicCustomers: React.FC = () => {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [searchText, setSearchText] = useState('');
    const [filters, setFilters] = useState({ customerType: '潜在客户', customerValue: '' });

    useEffect(() => {
        fetchPublicCustomers();
    }, [pagination.current, pagination.pageSize, searchText, filters]);

    const fetchPublicCustomers = async () => {
        setLoading(true);
        try {
            const params = {
                page: pagination.current,
                limit: pagination.pageSize,
                search: searchText,
                ...filters
            };
            const response = await api.get('/customers', { params });
            setCustomers(response.data.customers);
            setPagination(prev => ({
                ...prev,
                total: response.data.pagination.total
            }));
        } catch (error: any) {
            message.error('获取公海客户失败');
        } finally {
            setLoading(false);
        }
    };

    const handleClaimCustomer = async (id: string) => {
        try {
            await api.put(`/customers/${id}`, { customerType: '新客户' });
            message.success('领取成功');
            fetchPublicCustomers();
        } catch (error: any) {
            message.error('领取失败');
        }
    };

    const handleBatchClaim = async () => {
        if (selectedRowKeys.length === 0) {
            message.warning('请选择要领取的客户');
            return;
        }
        try {
            await api.put('/customers/batch/update', {
                ids: selectedRowKeys,
                updates: { customerType: '新客户' }
            });
            message.success(`成功领取 ${selectedRowKeys.length} 个客户`);
            setSelectedRowKeys([]);
            fetchPublicCustomers();
        } catch (error: any) {
            message.error('批量领取失败');
        }
    };

    const columns = [
        {
            title: '客户姓名',
            dataIndex: 'name',
            key: 'name',
            width: 120
        },
        {
            title: '公司',
            dataIndex: 'company',
            key: 'company',
            width: 150
        },
        {
            title: '邮箱',
            dataIndex: 'email',
            key: 'email',
            width: 180
        },
        {
            title: '电话',
            dataIndex: 'phone',
            key: 'phone',
            width: 130
        },
        {
            title: '行业',
            dataIndex: 'industry',
            key: 'industry',
            width: 120
        },
        {
            title: '客户价值',
            dataIndex: 'customerValue',
            key: 'customerValue',
            width: 100,
            render: (value: string) => {
                const colorMap: any = {
                    '高价值': 'red',
                    '中价值': 'orange',
                    '低价值': 'default'
                };
                return <Tag color={colorMap[value]}>{value}</Tag>;
            }
        },
        {
            title: '创建时间',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 150,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
        },
        {
            title: '操作',
            key: 'action',
            width: 100,
            fixed: 'right' as const,
            render: (_: any, record: any) => (
                <Space size="small">
                    <Popconfirm
                        title="确定要领取这个客户吗？"
                        onConfirm={() => handleClaimCustomer(record._id)}
                        okText="确定"
                        cancelText="取消"
                    >
                        <Button type="link" size="small" icon={<UserAddOutlined />}>
                            领取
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
                pill="Public Pool"
                pillIcon={<GlobalOutlined />}
                title="公海客户"
                gradientSuffix="· Pool"
                subtitle="待领取或回收至公海的客户资源。"
                accent="cyan"
            />

            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={8}>
                    <Card>
                        <Statistic
                            title="公海客户总数"
                            value={pagination.total}
                            suffix="个"
                        />
                    </Card>
                </Col>
            </Row>

            <Card>
                <Space style={{ marginBottom: 16 }} wrap>
                    <LabeledFilterItem label="关键词：" minWidth={360}>
                        <Search
                            placeholder="搜索客户姓名、公司或邮箱"
                            allowClear
                            style={{ width: 300 }}
                            onSearch={value => {
                                setSearchText(value);
                                setPagination(prev => ({ ...prev, current: 1 }));
                            }}
                        />
                    </LabeledFilterItem>
                    <LabeledFilterItem label="客户价值：" minWidth={220}>
                        <Select
                            placeholder="客户价值"
                            allowClear
                            style={{ width: 120 }}
                            onChange={value => {
                                setFilters(prev => ({ ...prev, customerValue: value || '' }));
                                setPagination(prev => ({ ...prev, current: 1 }));
                            }}
                        >
                            <Option value="高价值">高价值</Option>
                            <Option value="中价值">中价值</Option>
                            <Option value="低价值">低价值</Option>
                        </Select>
                    </LabeledFilterItem>
                    <Button
                        type="primary"
                        icon={<UserAddOutlined />}
                        onClick={handleBatchClaim}
                        disabled={selectedRowKeys.length === 0}
                    >
                        批量领取 ({selectedRowKeys.length})
                    </Button>
                    <Button icon={<ReloadOutlined />} onClick={fetchPublicCustomers}>
                        刷新
                    </Button>
                </Space>

                <Table
                    rowSelection={rowSelection}
                    columns={columns}
                    dataSource={customers}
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
                    scroll={{ x: 1200 }}
                />
            </Card>
        </div>
    );
};

export default PublicCustomers;
