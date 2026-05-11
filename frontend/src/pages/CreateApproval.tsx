//发起审批
import React, { useState, useEffect } from 'react';
import {
    Form, Input, Select, DatePicker, InputNumber, Button, Card, Steps,
    message, Upload, Space, Row, Col, Divider, Radio
} from 'antd';
import {
    UploadOutlined, SaveOutlined, SendOutlined,
    UserOutlined, ClockCircleOutlined, DollarOutlined, SettingOutlined,
    FileAddOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';

const { Option } = Select;
const { TextArea } = Input;
const { RangePicker } = DatePicker;

interface Employee {
    _id: string;
    name: string;
    position: string;
    departmentName: string;
}

const CreateApproval: React.FC = () => {
    const [form] = Form.useForm();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [approvalType, setApprovalType] = useState('');
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [approvers, setApprovers] = useState<any[]>([{ nodeId: 1 }]);

    const approvalTypeConfig = [
        {
            type: '人事',
            icon: <UserOutlined style={{ fontSize: 24 }} />,
            color: '#1890ff',
            subTypes: ['入职申请', '离职申请', '转正申请', '调岗申请', '加薪申请']
        },
        {
            type: '考勤',
            icon: <ClockCircleOutlined style={{ fontSize: 24 }} />,
            color: '#52c41a',
            subTypes: ['请假申请', '加班申请', '出差申请', '外出申请', '补卡申请']
        },
        {
            type: '财务',
            icon: <DollarOutlined style={{ fontSize: 24 }} />,
            color: '#faad14',
            subTypes: ['报销申请', '借款申请', '付款申请', '发票申请', '预算申请']
        },
        {
            type: '行政',
            icon: <SettingOutlined style={{ fontSize: 24 }} />,
            color: '#722ed1',
            subTypes: ['用品申请', '资产申请', '会议室申请', '用车申请', '印章申请']
        }
    ];

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const response = await api.get('/employees', { params: { limit: 1000, status: '在职' } });
            setEmployees(response.data.employees);
        } catch (error) {
            console.error('获取员工列表失败', error);
        }
    };

    const handleTypeSelect = (type: string, subType: string) => {
        setApprovalType(type);
        form.setFieldsValue({ type, subType });
        setCurrentStep(1);
    };

    const addApprover = () => {
        setApprovers([...approvers, { nodeId: approvers.length + 1 }]);
    };

    const removeApprover = (index: number) => {
        const newApprovers = approvers.filter((_, i) => i !== index);
        setApprovers(newApprovers);
    };

    const handleSubmit = async (isDraft = false) => {
        try {
            const values = await form.validateFields();
            setLoading(true);

            // 构建审批流程
            const approvalFlow = approvers.map((approver, index) => {
                const approverId = values[`approver_${index}`];
                const employee = employees.find(e => e._id === approverId);
                return {
                    nodeId: index + 1,
                    nodeName: `审批节点${index + 1}`,
                    approverId,
                    approverName: employee?.name,
                    approverPosition: employee?.position,
                    action: '待审批',
                    isRequired: true
                };
            });

            // 构建抄送列表
            const ccList = (values.ccList || []).map((employeeId: string) => {
                const employee = employees.find(e => e._id === employeeId);
                return {
                    employeeId,
                    employeeName: employee?.name,
                    readStatus: false
                };
            });

            // 处理日期范围
            let startDate, endDate, duration;
            if (values.dateRange) {
                startDate = values.dateRange[0].toISOString();
                endDate = values.dateRange[1].toISOString();
                duration = values.dateRange[1].diff(values.dateRange[0], 'day') + 1;
            }

            const data = {
                type: values.type,
                subType: values.subType,
                title: values.title,
                content: values.content,
                amount: values.amount || 0,
                startDate,
                endDate,
                duration,
                urgency: values.urgency || '普通',
                approvalFlow,
                ccList,
                details: {
                    reason: values.reason,
                    destination: values.destination,
                    items: values.items
                },
                status: isDraft ? '草稿' : '待审批'
            };

            await api.post('/approvals', data);
            message.success(isDraft ? '保存草稿成功' : '提交成功');
            navigate('/approvals');
        } catch (error: any) {
            message.error(error.response?.data?.message || '提交失败');
        } finally {
            setLoading(false);
        }
    };

    const steps = [
        { title: '选择类型', description: '选择审批类型' },
        { title: '填写内容', description: '填写审批详情' },
        { title: '设置流程', description: '设置审批人' }
    ];

    return (
        <div>
            <PageHeader
                pill="New Approval"
                pillIcon={<FileAddOutlined />}
                title="发起审批"
                gradientSuffix="· Create"
                subtitle="选择审批类型、填写内容并设置审批流程。"
                accent="violet"
                actions={
                    <Button onClick={() => navigate('/approvals')}>返回</Button>
                }
            />
            <Card variant="borderless" style={{ background: 'transparent', boxShadow: 'none' }} styles={{ body: { padding: 0 } }}>
                <Steps current={currentStep} items={steps} style={{ marginBottom: 24 }} />

                <Form form={form} layout="vertical">
                    {/* 步骤1：选择类型 */}
                    {currentStep === 0 && (
                        <div style={{ padding: '20px 0' }}>
                            <div style={{
                                textAlign: 'center',
                                marginBottom: 40,
                                fontSize: 20,
                                fontWeight: 600,
                                color: '#262626'
                            }}>
                                请选择审批类型
                            </div>
                            {approvalTypeConfig.map((config) => (
                                <div key={config.type} style={{ marginBottom: 40 }}>
                                    <Divider orientation="left" style={{
                                        borderColor: config.color,
                                        fontSize: 16,
                                        fontWeight: 600
                                    }}>
                                        <Space size={12}>
                                            <span style={{
                                                color: config.color,
                                                display: 'flex',
                                                alignItems: 'center'
                                            }}>
                                                {config.icon}
                                            </span>
                                            <span style={{ color: config.color }}>
                                                {config.type}
                                            </span>
                                        </Space>
                                    </Divider>
                                    <Row gutter={[16, 16]} style={{ marginTop: 20 }}>
                                        {config.subTypes.map((subType) => (
                                            <Col xs={24} sm={12} md={8} lg={6} key={subType}>
                                                <Card
                                                    hoverable
                                                    onClick={() => handleTypeSelect(config.type, subType)}
                                                    style={{
                                                        textAlign: 'center',
                                                        borderRadius: 8,
                                                        border: `2px solid ${config.color}20`,
                                                        cursor: 'pointer',
                                                        transition: 'all 0.3s ease',
                                                        height: '100%'
                                                    }}
                                                    styles={{
                                                        body: {
                                                            padding: '28px 20px',
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            minHeight: 80
                                                        }
                                                    }}
                                                    onMouseEnter={(e) => {
                                                        e.currentTarget.style.borderColor = config.color;
                                                        e.currentTarget.style.boxShadow = `0 4px 12px ${config.color}40`;
                                                        e.currentTarget.style.transform = 'translateY(-4px)';
                                                    }}
                                                    onMouseLeave={(e) => {
                                                        e.currentTarget.style.borderColor = `${config.color}20`;
                                                        e.currentTarget.style.boxShadow = 'none';
                                                        e.currentTarget.style.transform = 'translateY(0)';
                                                    }}
                                                >
                                                    <div style={{
                                                        fontSize: 15,
                                                        fontWeight: 500,
                                                        color: '#262626',
                                                        lineHeight: 1.5
                                                    }}>
                                                        {subType}
                                                    </div>
                                                </Card>
                                            </Col>
                                        ))}
                                    </Row>
                                </div>
                            ))}

                            <Form.Item name="type" hidden>
                                <Input />
                            </Form.Item>
                            <Form.Item name="subType" hidden>
                                <Input />
                            </Form.Item>
                        </div>
                    )}

                    {/* 步骤2：填写内容 */}
                    {currentStep === 1 && (
                        <div style={{ padding: '20px 0' }}>
                            <Card
                                size="small"
                                style={{
                                    marginBottom: 24,
                                    background: '#fafafa',
                                    border: 'none'
                                }}
                            >
                                <Form.Item
                                    name="urgency"
                                    label={<span style={{ fontWeight: 600 }}>紧急程度</span>}
                                    initialValue="普通"
                                    style={{ marginBottom: 0 }}
                                >
                                    <Radio.Group size="large">
                                        <Radio.Button value="普通">🟢 普通</Radio.Button>
                                        <Radio.Button value="紧急">🟡 紧急</Radio.Button>
                                        <Radio.Button value="特急">🔴 特急</Radio.Button>
                                    </Radio.Group>
                                </Form.Item>
                            </Card>

                            <Form.Item
                                name="title"
                                label="申请标题"
                                rules={[{ required: true, message: '请输入申请标题' }]}
                            >
                                <Input placeholder="请输入申请标题" size="large" />
                            </Form.Item>

                            <Form.Item
                                name="content"
                                label="申请说明"
                                rules={[{ required: true, message: '请输入申请说明' }]}
                            >
                                <TextArea rows={4} placeholder="请详细说明申请内容" />
                            </Form.Item>

                            {/* 考勤类审批显示日期范围 */}
                            {approvalType === '考勤' && (
                                <Form.Item
                                    name="dateRange"
                                    label="时间范围"
                                    rules={[{ required: true, message: '请选择时间范围' }]}
                                >
                                    <RangePicker style={{ width: '100%' }} />
                                </Form.Item>
                            )}

                            {/* 财务类审批显示金额 */}
                            {approvalType === '财务' && (
                                <Form.Item
                                    name="amount"
                                    label="金额（元）"
                                    rules={[{ required: true, message: '请输入金额' }]}
                                >
                                    <InputNumber
                                        style={{ width: '100%' }}
                                        min={0}
                                        precision={2}
                                        placeholder="请输入金额"
                                    />
                                </Form.Item>
                            )}

                            <Form.Item name="reason" label="申请原因">
                                <TextArea rows={3} placeholder="请说明申请原因" />
                            </Form.Item>

                            <Form.Item name="attachments" label="附件">
                                <Upload>
                                    <Button icon={<UploadOutlined />}>上传附件</Button>
                                </Upload>
                            </Form.Item>
                        </div>
                    )}

                    {/* 步骤3：设置审批流程 */}
                    {currentStep === 2 && (
                        <div style={{ padding: '20px 0' }}>
                            <Card
                                title={
                                    <span style={{ fontSize: 16, fontWeight: 600 }}>
                                        📋 审批流程设置
                                    </span>
                                }
                                size="small"
                                style={{
                                    marginBottom: 24,
                                    borderRadius: 8,
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                                }}
                            >
                                {approvers.map((_, index) => (
                                    <div
                                        key={index}
                                        style={{
                                            marginBottom: 16,
                                            padding: 16,
                                            background: '#fafafa',
                                            borderRadius: 8,
                                            border: '1px solid #f0f0f0'
                                        }}
                                    >
                                        <Row gutter={16} align="middle">
                                            <Col flex="auto">
                                                <Form.Item
                                                    name={`approver_${index}`}
                                                    label={
                                                        <span style={{ fontWeight: 600 }}>
                                                            审批节点 {index + 1}
                                                        </span>
                                                    }
                                                    rules={[{ required: true, message: '请选择审批人' }]}
                                                    style={{ marginBottom: 0 }}
                                                >
                                                    <Select
                                                        placeholder="请选择审批人"
                                                        showSearch
                                                        size="large"
                                                        optionFilterProp="children"
                                                    >
                                                        {employees.map(emp => (
                                                            <Option key={emp._id} value={emp._id}>
                                                                👤 {emp.name} - {emp.position} - {emp.departmentName}
                                                            </Option>
                                                        ))}
                                                    </Select>
                                                </Form.Item>
                                            </Col>
                                            {approvers.length > 1 && (
                                                <Col>
                                                    <Button
                                                        danger
                                                        onClick={() => removeApprover(index)}
                                                        style={{ marginTop: 30 }}
                                                    >
                                                        删除
                                                    </Button>
                                                </Col>
                                            )}
                                        </Row>
                                    </div>
                                ))}
                                <Button
                                    type="dashed"
                                    onClick={addApprover}
                                    block
                                    size="large"
                                    style={{
                                        marginTop: 8,
                                        borderRadius: 8,
                                        height: 48
                                    }}
                                >
                                    ➕ 添加审批节点
                                </Button>
                            </Card>

                            <Card
                                size="small"
                                style={{
                                    borderRadius: 8,
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                                }}
                            >
                                <Form.Item
                                    name="ccList"
                                    label={
                                        <span style={{ fontWeight: 600 }}>
                                            📧 抄送人（可选）
                                        </span>
                                    }
                                    style={{ marginBottom: 0 }}
                                >
                                    <Select
                                        mode="multiple"
                                        placeholder="请选择抄送人"
                                        showSearch
                                        size="large"
                                        optionFilterProp="children"
                                        maxTagCount="responsive"
                                    >
                                        {employees.map(emp => (
                                            <Option key={emp._id} value={emp._id}>
                                                👤 {emp.name} - {emp.position}
                                            </Option>
                                        ))}
                                    </Select>
                                </Form.Item>
                            </Card>
                        </div>
                    )}

                    {/* 步骤按钮 */}
                    <div style={{
                        marginTop: 40,
                        padding: '24px 0',
                        textAlign: 'center',
                        borderTop: '1px solid #f0f0f0'
                    }}>
                        <Space size="large">
                            {currentStep > 0 && currentStep < 2 && (
                                <Button
                                    size="large"
                                    onClick={() => setCurrentStep(currentStep - 1)}
                                    style={{ minWidth: 120 }}
                                >
                                    ← 上一步
                                </Button>
                            )}
                            {currentStep === 1 && (
                                <Button
                                    type="primary"
                                    size="large"
                                    onClick={() => setCurrentStep(2)}
                                    style={{ minWidth: 120 }}
                                >
                                    下一步 →
                                </Button>
                            )}
                            {currentStep === 2 && (
                                <>
                                    <Button
                                        size="large"
                                        onClick={() => setCurrentStep(1)}
                                        style={{ minWidth: 120 }}
                                    >
                                        ← 上一步
                                    </Button>
                                    <Button
                                        size="large"
                                        icon={<SaveOutlined />}
                                        onClick={() => handleSubmit(true)}
                                        loading={loading}
                                        style={{ minWidth: 120 }}
                                    >
                                        保存草稿
                                    </Button>
                                    <Button
                                        type="primary"
                                        size="large"
                                        icon={<SendOutlined />}
                                        onClick={() => handleSubmit(false)}
                                        loading={loading}
                                        style={{
                                            minWidth: 120,
                                            background: '#52c41a',
                                            borderColor: '#52c41a'
                                        }}
                                    >
                                        提交审批
                                    </Button>
                                </>
                            )}
                        </Space>
                    </div>
                </Form>
            </Card>
        </div>
    );
};

export default CreateApproval;
