//审批列表
import React, { useState, useEffect } from 'react';
import {
    Table, Button, Input, Space, Modal, Tag, message, Tabs, Card,
    Popconfirm, Select, Descriptions, Timeline, Row, Col, Statistic
} from 'antd';
import {
    PlusOutlined, SearchOutlined, EyeOutlined, DeleteOutlined,
    CheckOutlined, CloseOutlined, RollbackOutlined, AuditOutlined, EditOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import dayjs from 'dayjs';
import PageHeader from '../components/PageHeader/PageHeader';
import LabeledFilterItem from '../components/Filters/LabeledFilterItem';

const { Option } = Select;
const { TextArea } = Input;

interface Approval {
    _id: string;
    approvalNumber: string;
    type: string;
    subType: string;
    title: string;
    content: string;
    amount: number;
    startDate?: string;
    endDate?: string;
    duration?: number;
    applicantName: string;
    applicantDepartment: string;
    status: string;
    urgency: string;
    approvalFlow: ApprovalFlowNode[];
    createdAt: string;
}

interface ApprovalFlowNode {
    approverId?: string | { _id?: string };
    approverName?: string;
    approverPosition?: string;
    action: string;
}

const ACTIVE_STATUSES = ['待审批', '审批中'];

const getEmptyStateText = (view: string) => {
    if (view === 'pending') {
        return '当前没有待你审批的记录，已处理的单据可在“我已审批”查看。';
    }

    if (view === 'approved') {
        return '当前没有已审批记录。';
    }

    if (view === 'cc') {
        return '当前没有抄送给你的审批。';
    }

    if (view === 'my') {
        return '当前没有你发起的审批。';
    }

    return '暂无审批数据。';
};
/**
 * 审批中心列表页，负责展示与当前用户相关的审批并承接审批、撤回、编辑等操作入口。
 */
const Approvals: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [approvals, setApprovals] = useState<Approval[]>([]);
    const [searchText, setSearchText] = useState('');
    const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [typeFilter, setTypeFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [urgencyFilter, setUrgencyFilter] = useState('');
    const [currentView, setCurrentView] = useState('all');
    const [detailVisible, setDetailVisible] = useState(false);
    const [approveVisible, setApproveVisible] = useState(false);
    const [currentApproval, setCurrentApproval] = useState<Approval | null>(null);
    const [approveAction, setApproveAction] = useState('');
    const [approveComment, setApproveComment] = useState('');
    const [stats, setStats] = useState<any>({});

    useEffect(() => {
        fetchApprovals();
        fetchStats();
    }, [searchText, pagination.current, pagination.pageSize, typeFilter, statusFilter, urgencyFilter, currentView]);

    useEffect(() => {
        setSelectedRowKeys([]);
    }, [currentView]);

    const fetchApprovals = async () => {
        setLoading(true);
        try {
            const response = await api.get('/approvals', {
                params: {
                    page: pagination.current,
                    limit: pagination.pageSize,
                    search: searchText,
                    type: typeFilter,
                    status: statusFilter,
                    urgency: urgencyFilter,
                    view: currentView
                }
            });
            setApprovals(response.data.approvals);
            setPagination(prev => ({ ...prev, total: response.data.pagination.total }));
        } catch (error) {
            message.error('获取审批列表失败');
        }
        setLoading(false);
    };

    const fetchStats = async () => {
        try {
            const response = await api.get('/approvals/stats/overview');
            setStats(response.data);
        } catch (error) {
            console.error('获取统计数据失败', error);
        }
    };

    const handleViewDetail = async (record: Approval) => {
        try {
            const response = await api.get(`/approvals/${record._id}`);
            setCurrentApproval(response.data.approval);
            setDetailVisible(true);
        } catch (error: any) {
            message.error(error.response?.data?.message || '获取详情失败');
        }
    };

    const handleApprove = (record: Approval, action: string) => {
        setCurrentApproval(record);
        setApproveAction(action);
        setApproveComment('');
        setApproveVisible(true);
    };

    const handleSubmitApprove = async () => {
        if (!currentApproval) return;

        try {
            await api.post(`/approvals/${currentApproval._id}/approve`, {
                action: approveAction,
                comment: approveComment
            });
            message.success('审批成功');
            setApproveVisible(false);
            setCurrentApproval(null);
            setApproveComment('');

            if (currentView === 'pending') {
                setCurrentView('approved');
            } else {
                fetchApprovals();
                fetchStats();
            }
        } catch (error: any) {
            message.error(error.response?.data?.message || '审批失败');
        }
    };

    const handleWithdraw = async (id: string) => {
        try {
            await api.post(`/approvals/${id}/withdraw`);
            message.success('撤回成功');
            fetchApprovals();
            fetchStats();
        } catch (error: any) {
            message.error(error.response?.data?.message || '撤回失败');
        }
    };

    const handleEdit = (id: string) => {
        navigate(`/create-approval?id=${id}`);
    };

    const handleDelete = async (id: string) => {
        try {
            await api.delete(`/approvals/${id}`);
            message.success('删除成功');
            fetchApprovals();
        } catch (error: any) {
            message.error(error.response?.data?.message || '删除失败');
        }
    };

    const handleBatchDelete = async () => {
        try {
            await api.delete('/approvals/batch/delete', {
                data: { ids: selectedRowKeys }
            });
            message.success('批量删除成功');
            setSelectedRowKeys([]);
            fetchApprovals();
        } catch (error: any) {
            message.error(error.response?.data?.message || '批量删除失败');
        }
    };

    const columns = [
        {
            title: '审批编号',
            dataIndex: 'approvalNumber',
            key: 'approvalNumber',
            width: 150
        },
        {
            title: '类型',
            dataIndex: 'type',
            key: 'type',
            width: 80,
            render: (type: string) => <Tag color="blue">{type}</Tag>
        },
        {
            title: '具体类型',
            dataIndex: 'subType',
            key: 'subType',
            width: 100
        },
        {
            title: '标题',
            dataIndex: 'title',
            key: 'title',
            ellipsis: true
        },
        {
            title: '申请人',
            dataIndex: 'applicantName',
            key: 'applicantName',
            width: 100
        },
        {
            title: '部门',
            dataIndex: 'applicantDepartment',
            key: 'applicantDepartment',
            width: 120
        },
        {
            title: '紧急程度',
            dataIndex: 'urgency',
            key: 'urgency',
            width: 100,
            render: (urgency: string) => {
                const colors: Record<string, string> = {
                    '普通': 'default',
                    '紧急': 'orange',
                    '特急': 'red'
                };
                return <Tag color={colors[urgency]}>{urgency}</Tag>;
            }
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            width: 100,
            render: (status: string) => {
                const colors: Record<string, string> = {
                    '草稿': 'default',
                    '待审批': 'default',
                    '审批中': 'processing',
                    '已通过': 'success',
                    '已驳回': 'error',
                    '已撤回': 'warning'
                };
                return <Tag color={colors[status]}>{status}</Tag>;
            }
        },
        {
            title: '申请时间',
            dataIndex: 'createdAt',
            key: 'createdAt',
            width: 160,
            render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm')
        },
        {
            title: '操作',
            key: 'action',
            fixed: 'right' as const,
            width: 200,
            render: (_: any, record: Approval) => (
                <Space size="small">
                    <Button
                        type="link"
                        size="small"
                        icon={<EyeOutlined />}
                        onClick={() => handleViewDetail(record)}
                    >
                        详情
                    </Button>
                    {currentView === 'pending' && ACTIVE_STATUSES.includes(record.status) && (
                        <>
                            <Button
                                type="link"
                                size="small"
                                icon={<CheckOutlined />}
                                onClick={() => handleApprove(record, '同意')}
                            >
                                同意
                            </Button>
                            <Button
                                type="link"
                                size="small"
                                danger
                                icon={<CloseOutlined />}
                                onClick={() => handleApprove(record, '驳回')}
                            >
                                驳回
                            </Button>
                        </>
                    )}
                    {currentView === 'my' && ACTIVE_STATUSES.includes(record.status) && (
                        <Popconfirm
                            title="确定要撤回吗？"
                            onConfirm={() => handleWithdraw(record._id)}
                            okText="确定"
                            cancelText="取消"
                        >
                            <Button
                                type="link"
                                size="small"
                                icon={<RollbackOutlined />}
                            >
                                撤回
                            </Button>
                        </Popconfirm>
                    )}
                    {currentView === 'my' && ['草稿', '待审批'].includes(record.status) && (
                        <Button
                            type="link"
                            size="small"
                            icon={<EditOutlined />}
                            onClick={() => handleEdit(record._id)}
                        >
                            编辑
                        </Button>
                    )}
                    {currentView === 'my' && !ACTIVE_STATUSES.includes(record.status) && (
                        <Popconfirm
                            title="确定要删除吗？"
                            onConfirm={() => handleDelete(record._id)}
                            okText="确定"
                            cancelText="取消"
                        >
                            <Button
                                type="link"
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                            >
                                删除
                            </Button>
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ];

    const rowSelection = {
        selectedRowKeys,
        onChange: (keys: React.Key[]) => setSelectedRowKeys(keys),
        getCheckboxProps: (record: Approval) => ({
            disabled: ACTIVE_STATUSES.includes(record.status)
        })
    };

    const tabItems = [
        { key: 'all', label: `全部 (${stats.allApprovals || 0})` },
        { key: 'my', label: `我发起的` },
        { key: 'pending', label: `待我审批 (${stats.pendingApprovals || 0})` },
        { key: 'approved', label: `我已审批 (${stats.approvedByMe || 0})` },
        { key: 'cc', label: `抄送我的 (${stats.ccToMe || 0})` }
    ];

    return (
        <div>
            <PageHeader
                pill="Approvals"
                pillIcon={<AuditOutlined />}
                title="审批中心"
                gradientSuffix="· Approval"
                subtitle="我发起的与待我处理的审批工作流。"
                accent="amber"
            />
            <Row gutter={16} style={{ marginBottom: 16 }}>
                <Col span={6}>
                    <Card>
                        <Statistic title="我发起的" value={stats.myApprovals || 0} />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic
                            title="待我审批"
                            value={stats.pendingApprovals || 0}
                            valueStyle={{ color: '#cf1322' }}
                        />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic title="我已审批" value={stats.approvedByMe || 0} />
                    </Card>
                </Col>
                <Col span={6}>
                    <Card>
                        <Statistic title="抄送我的" value={stats.ccToMe || 0} />
                    </Card>
                </Col>
            </Row>

            <Card>
                <Tabs
                    activeKey={currentView}
                    onChange={setCurrentView}
                    items={tabItems}
                    tabBarExtraContent={
                        <Button
                            type="primary"
                            icon={<PlusOutlined />}
                            onClick={() => navigate('/create-approval')}
                        >
                            发起审批
                        </Button>
                    }
                />

                <Space style={{ marginBottom: 16 }} wrap>
                    <LabeledFilterItem label="关键词：" minWidth={310}>
                        <Input
                            placeholder="搜索审批编号、标题、申请人"
                            prefix={<SearchOutlined />}
                            value={searchText}
                            onChange={(e) => setSearchText(e.target.value)}
                            style={{ width: 250 }}
                        />
                    </LabeledFilterItem>
                    <LabeledFilterItem label="审批类型：" minWidth={210}>
                        <Select
                            placeholder="审批类型"
                            style={{ width: 120 }}
                            allowClear
                            value={typeFilter || undefined}
                            onChange={(value) => setTypeFilter(value || '')}
                        >
                            <Option value="人事">人事</Option>
                            <Option value="考勤">考勤</Option>
                            <Option value="财务">财务</Option>
                            <Option value="行政">行政</Option>
                        </Select>
                    </LabeledFilterItem>
                    <LabeledFilterItem label="审批状态：" minWidth={210}>
                        <Select
                            placeholder="审批状态"
                            style={{ width: 120 }}
                            allowClear
                            value={statusFilter || undefined}
                            onChange={(value) => setStatusFilter(value || '')}
                        >
                            <Option value="草稿">草稿</Option>
                            <Option value="待审批">待审批</Option>
                            <Option value="审批中">审批中</Option>
                            <Option value="已通过">已通过</Option>
                            <Option value="已驳回">已驳回</Option>
                            <Option value="已撤回">已撤回</Option>
                        </Select>
                    </LabeledFilterItem>
                    <LabeledFilterItem label="紧急程度：" minWidth={210}>
                        <Select
                            placeholder="紧急程度"
                            style={{ width: 120 }}
                            allowClear
                            value={urgencyFilter || undefined}
                            onChange={(value) => setUrgencyFilter(value || '')}
                        >
                            <Option value="普通">普通</Option>
                            <Option value="紧急">紧急</Option>
                            <Option value="特急">特急</Option>
                        </Select>
                    </LabeledFilterItem>
                    {currentView === 'my' && selectedRowKeys.length > 0 && (
                        <Popconfirm
                            title={`确定要删除选中的 ${selectedRowKeys.length} 条审批吗？`}
                            onConfirm={handleBatchDelete}
                            okText="确定"
                            cancelText="取消"
                        >
                            <Button danger>批量删除</Button>
                        </Popconfirm>
                    )}
                </Space>

                <Table
                    rowSelection={currentView === 'my' ? rowSelection : undefined}
                    columns={columns}
                    dataSource={approvals}
                rowKey="_id"
                loading={loading}
                locale={{ emptyText: getEmptyStateText(currentView) }}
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
                    scroll={{ x: 1400 }}
                />
            </Card>

            {/* 审批详情弹窗 */}
            <Modal
                title="审批详情"
                open={detailVisible}
                onCancel={() => setDetailVisible(false)}
                footer={null}
                width={800}
            >
                {currentApproval && (
                    <div>
                        <Descriptions column={2} bordered>
                            <Descriptions.Item label="审批编号">{currentApproval.approvalNumber}</Descriptions.Item>
                            <Descriptions.Item label="审批类型">
                                <Tag color="blue">{currentApproval.type}</Tag> {currentApproval.subType}
                            </Descriptions.Item>
                            <Descriptions.Item label="申请人">{currentApproval.applicantName}</Descriptions.Item>
                            <Descriptions.Item label="部门">{currentApproval.applicantDepartment}</Descriptions.Item>
                            <Descriptions.Item label="紧急程度">
                                <Tag color={currentApproval.urgency === '特急' ? 'red' : currentApproval.urgency === '紧急' ? 'orange' : 'default'}>
                                    {currentApproval.urgency}
                                </Tag>
                            </Descriptions.Item>
                            <Descriptions.Item label="状态">
                                <Tag color={
                                    currentApproval.status === '已通过' ? 'success' :
                                        currentApproval.status === '已驳回' ? 'error' :
                                            currentApproval.status === '审批中' ? 'processing' : 'default'
                                }>
                                    {currentApproval.status}
                                </Tag>
                            </Descriptions.Item>
                            {currentApproval.amount > 0 && (
                                <Descriptions.Item label="金额">¥{currentApproval.amount.toFixed(2)}</Descriptions.Item>
                            )}
                            {currentApproval.startDate && (
                                <Descriptions.Item label="时间范围">
                                    {dayjs(currentApproval.startDate).format('YYYY-MM-DD')} 至 {dayjs(currentApproval.endDate).format('YYYY-MM-DD')}
                                    （{currentApproval.duration}天）
                                </Descriptions.Item>
                            )}
                            <Descriptions.Item label="申请标题" span={2}>{currentApproval.title}</Descriptions.Item>
                            <Descriptions.Item label="申请内容" span={2}>
                                {currentApproval.content}
                            </Descriptions.Item>
                        </Descriptions>

                        <div style={{ marginTop: 24 }}>
                            <h4>审批流程</h4>
                            <Timeline>
                                {currentApproval.approvalFlow.map((node: any, index: number) => (
                                    <Timeline.Item
                                        key={index}
                                        color={
                                            node.action === '同意' ? 'green' :
                                                node.action === '驳回' ? 'red' :
                                                    node.action === '待审批' ? 'blue' : 'gray'
                                        }
                                    >
                                        <p><strong>{node.nodeName}</strong></p>
                                        <p>审批人：{node.approverName} - {node.approverPosition}</p>
                                        <p>状态：<Tag>{node.action}</Tag></p>
                                        {node.comment && <p>意见：{node.comment}</p>}
                                        {node.approvalDate && (
                                            <p>时间：{dayjs(node.approvalDate).format('YYYY-MM-DD HH:mm:ss')}</p>
                                        )}
                                    </Timeline.Item>
                                ))}
                            </Timeline>
                        </div>
                    </div>
                )}
            </Modal>

            {/* 审批操作弹窗 */}
            <Modal
                title={approveAction === '同意' ? '同意审批' : '驳回审批'}
                open={approveVisible}
                onOk={handleSubmitApprove}
                onCancel={() => setApproveVisible(false)}
                okText="确定"
                cancelText="取消"
            >
                <TextArea
                    rows={4}
                    placeholder="请输入审批意见（可选）"
                    value={approveComment}
                    onChange={(e) => setApproveComment(e.target.value)}
                />
            </Modal>
        </div>
    );
};

export default Approvals;
