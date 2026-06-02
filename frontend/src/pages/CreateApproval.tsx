import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Radio,
  Row,
  Select,
  Space,
  Tag,
  Typography,
  Upload,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  FileAddOutlined,
  SaveOutlined,
  SendOutlined,
  SettingOutlined,
  TeamOutlined,
  UploadOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { DatePicker } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import PageHeader from '../components/PageHeader/PageHeader';
import { accents, shadcnPalette } from '../theme/shadcnTheme';

const { RangePicker } = DatePicker;
const { TextArea } = Input;
const { Text, Title, Paragraph } = Typography;

interface Employee {
  _id: string;
  name: string;
  position: string;
  departmentName: string;
}

type ApprovalType = '人事' | '考勤' | '财务' | '行政';
type UrgencyValue = '普通' | '紧急' | '特急';

interface ApprovalDetail {
  _id: string;
  type: ApprovalType;
  subType: string;
  title: string;
  content: string;
  amount: number;
  startDate?: string;
  endDate?: string;
  urgency?: UrgencyValue;
  status: string;
  approvalFlow: Array<{
    approverId: string | { _id?: string };
  }>;
  ccList?: Array<{
    employeeId: string | { _id?: string };
  }>;
  details?: {
    reason?: string;
    destination?: string;
    items?: string;
  };
}

interface ApprovalScenario {
  subType: string;
  summary: string;
}

interface ApprovalTypeConfig {
  type: ApprovalType;
  accent: keyof typeof accents;
  icon: React.ReactNode;
  summary: string;
  subTypes: ApprovalScenario[];
  titlePlaceholder: string;
  contentPlaceholder: string;
  reasonLabel: string;
  reasonPlaceholder: string;
  destinationLabel: string;
  destinationPlaceholder: string;
  itemsLabel: string;
  itemsPlaceholder: string;
  flowHint: string;
  tips: string[];
  amountLabel?: string;
  amountPlaceholder?: string;
  dateRangeLabel?: string;
}

interface ApprovalFormValues {
  type?: ApprovalType;
  subType?: string;
  title?: string;
  content?: string;
  amount?: number;
  urgency?: UrgencyValue;
  reason?: string;
  destination?: string;
  items?: string;
  dateRange?: [Dayjs, Dayjs];
  ccList?: string[];
}

type ApprovalFormState = ApprovalFormValues & Record<string, unknown>;

const approvalTypeConfigs: ApprovalTypeConfig[] = [
  {
    type: '人事',
    accent: 'blue',
    icon: <UserOutlined />,
    summary: '适合入转调离、加薪等人员变动审批。',
    subTypes: [
      { subType: '入职申请', summary: '说明岗位、到岗时间和编制。' },
      { subType: '离职申请', summary: '说明离职原因、交接和最后工作日。' },
      { subType: '转正申请', summary: '说明试用期表现和建议生效时间。' },
      { subType: '调岗申请', summary: '说明目标岗位与交接安排。' },
      { subType: '加薪申请', summary: '说明业绩依据和调整幅度。' },
    ],
    titlePlaceholder: '例如：张三转正申请',
    contentPlaceholder: '把背景、当前情况、建议动作和影响写清楚。',
    reasonLabel: '变动原因',
    reasonPlaceholder: '说明发起这次人事申请的原因。',
    destinationLabel: '关联岗位 / 部门',
    destinationPlaceholder: '例如：华东销售一部 / 高级销售顾问',
    itemsLabel: '补充材料',
    itemsPlaceholder: '交接事项、绩效依据、候选人材料等。',
    flowHint: '建议包含直属负责人和最终审批人。',
    tips: ['说明生效时间', '写清交接安排', '不要只写“申请审批”'],
  },
  {
    type: '考勤',
    accent: 'emerald',
    icon: <ClockCircleOutlined />,
    summary: '适合请假、加班、出差、外出、补卡等时间型审批。',
    subTypes: [
      { subType: '请假申请', summary: '说明请假区间和交接安排。' },
      { subType: '加班申请', summary: '说明加班事项和预估时长。' },
      { subType: '出差申请', summary: '说明时间、地点和出差目标。' },
      { subType: '外出申请', summary: '说明外出地点和联络方式。' },
      { subType: '补卡申请', summary: '说明缺卡日期和原因。' },
    ],
    titlePlaceholder: '例如：5月21日出差申请',
    contentPlaceholder: '写清时间、地点、影响范围和替代安排。',
    reasonLabel: '时间安排原因',
    reasonPlaceholder: '说明为什么必须请假/出差/加班。',
    destinationLabel: '地点 / 补位说明',
    destinationPlaceholder: '例如：上海客户现场 / 李四代跟进报价',
    itemsLabel: '行程 / 交接明细',
    itemsPlaceholder: '请假交接、出差安排、加班任务或补卡佐证。',
    flowHint: '通常直属上级审批即可，必要时再补会签。',
    tips: ['时间范围必填', '补位安排要具体', '出差建议写清主要会面对象'],
    dateRangeLabel: '时间范围',
  },
  {
    type: '财务',
    accent: 'amber',
    icon: <DollarOutlined />,
    summary: '适合报销、借款、付款、发票、预算类审批。',
    subTypes: [
      { subType: '报销申请', summary: '说明费用归属、金额和票据情况。' },
      { subType: '借款申请', summary: '说明借款用途和回收节点。' },
      { subType: '付款申请', summary: '说明付款对象和合同依据。' },
      { subType: '发票申请', summary: '说明开票信息和金额。' },
      { subType: '预算申请', summary: '说明预算用途和收益预期。' },
    ],
    titlePlaceholder: '例如：客户路演费用报销申请',
    contentPlaceholder: '写清这笔钱花在哪、为什么现在要花、依据是什么。',
    reasonLabel: '资金用途说明',
    reasonPlaceholder: '说明这笔钱解决什么问题。',
    destinationLabel: '收款对象 / 成本归属',
    destinationPlaceholder: '例如：上海会务供应商 / 市场部活动预算',
    itemsLabel: '费用明细',
    itemsPlaceholder: '逐项列出费用、合同编号、票据或预算测算。',
    flowHint: '建议包含业务负责人、预算负责人和财务审批。',
    tips: ['金额必须明确', '建议补合同/票据编号', '不要只写“报销一笔费用”'],
    amountLabel: '申请金额（元）',
    amountPlaceholder: '请输入金额',
  },
  {
    type: '行政',
    accent: 'indigo',
    icon: <SettingOutlined />,
    summary: '适合用品、资产、会议室、用车、印章等资源申请。',
    subTypes: [
      { subType: '用品申请', summary: '说明数量和用途。' },
      { subType: '资产申请', summary: '说明使用人和使用周期。' },
      { subType: '会议室申请', summary: '说明时间、人数和设备要求。' },
      { subType: '用车申请', summary: '说明路线、人数和时间。' },
      { subType: '印章申请', summary: '说明文件用途和风险边界。' },
    ],
    titlePlaceholder: '例如：客户签约会议室申请',
    contentPlaceholder: '写清资源用途、使用时间和影响范围。',
    reasonLabel: '申请用途',
    reasonPlaceholder: '说明为什么需要该资源。',
    destinationLabel: '资源对象 / 使用地点',
    destinationPlaceholder: '例如：A301会议室 / 行政公章',
    itemsLabel: '资源明细',
    itemsPlaceholder: '列出数量、时间、设备要求、文件名称等。',
    flowHint: '行政审批重点看资源冲突和责任归属。',
    tips: ['写清具体资源', '时间要具体到可排期', '责任人不要漏'],
  },
];

const urgencyOptions: Array<{ value: UrgencyValue; label: string }> = [
  { value: '普通', label: '普通' },
  { value: '紧急', label: '紧急' },
  { value: '特急', label: '特急' },
];

const defaultType = approvalTypeConfigs[0].type;

const typeLookup = approvalTypeConfigs.reduce<Record<ApprovalType, ApprovalTypeConfig>>((acc, item) => {
  acc[item.type] = item;
  return acc;
}, {} as Record<ApprovalType, ApprovalTypeConfig>);

const createApproverKey = () => `approver-${Math.random().toString(36).slice(2, 10)}`;

const emptyAttachmentList = () => [] as UploadFile[];

const employeeLabel = (employee: Employee) => `${employee.name} · ${employee.position} · ${employee.departmentName}`;

/**
 * 发起审批页，按审批类型切换字段文案和摘要提示，保持克制的双栏表单布局。
 */
const CreateApproval: React.FC = () => {
  const [form] = Form.useForm<ApprovalFormState>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [approverKeys, setApproverKeys] = useState<string[]>([createApproverKey()]);
  const [selectedType, setSelectedType] = useState<ApprovalType>(defaultType);
  const [selectedSubType, setSelectedSubType] = useState(typeLookup[defaultType].subTypes[0].subType);
  const [attachmentList] = useState<UploadFile[]>(emptyAttachmentList);

  const approvalId = searchParams.get('id');
  const isEditing = Boolean(approvalId);

  const typeConfig = typeLookup[selectedType];
  const accent = accents[typeConfig.accent];
  const formValues = Form.useWatch([], form) as ApprovalFormState | undefined;
  const currentScenario = typeConfig.subTypes.find((item) => item.subType === selectedSubType) ?? typeConfig.subTypes[0];

  const stats = useMemo(() => {
    const selectedApproverCount = approverKeys.filter((key) => typeof formValues?.[key] === 'string' && formValues[key]).length;
    return [
      {
        label: '审批类型',
        value: selectedType,
        accent: typeConfig.accent,
        icon: typeConfig.icon,
      },
      {
        label: '审批场景',
        value: selectedSubType,
        accent: typeConfig.accent,
        icon: <CheckCircleOutlined />,
      },
      {
        label: '审批节点',
        value: selectedApproverCount || approverKeys.length,
        suffix: '人',
        accent: 'violet' as const,
        icon: <TeamOutlined />,
      },
      {
        label: selectedType === '财务' ? '金额' : selectedType === '考勤' ? '时长' : '紧急度',
        value: selectedType === '财务'
          ? formValues?.amount
            ? `¥${Number(formValues.amount).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            : '未填写'
          : selectedType === '考勤'
            ? formValues?.dateRange
              ? `${formValues.dateRange[1].diff(formValues.dateRange[0], 'day') + 1} 天`
              : '未填写'
            : formValues?.urgency || '普通',
        accent: selectedType === '财务' ? 'amber' : selectedType === '考勤' ? 'emerald' : 'rose',
        icon: selectedType === '财务' ? <DollarOutlined /> : selectedType === '考勤' ? <CalendarOutlined /> : <ClockCircleOutlined />,
      },
    ];
  }, [approverKeys, formValues, selectedSubType, selectedType, typeConfig]);

  useEffect(() => {
    void fetchEmployees();
  }, []);

  useEffect(() => {
    if (approvalId) {
      void fetchApprovalDetail(approvalId);
      return;
    }

    form.setFieldsValue({
      type: defaultType,
      subType: typeLookup[defaultType].subTypes[0].subType,
      urgency: '普通',
    });
  }, [approvalId, form]);

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/employees', {
        params: { limit: 1000, status: '在职' },
      });
      setEmployees(response.data.employees);
    } catch (error) {
      console.error('获取员工列表失败', error);
    }
  };

  const fetchApprovalDetail = async (id: string) => {
    try {
      setInitialLoading(true);
      const response = await api.get(`/approvals/${id}`);
      const approval: ApprovalDetail = response.data.approval;
      const nextTypeConfig = typeLookup[approval.type];
      const nextSubType = nextTypeConfig.subTypes.some((item) => item.subType === approval.subType)
        ? approval.subType
        : nextTypeConfig.subTypes[0].subType;
      const nextApproverKeys = approval.approvalFlow.length > 0
        ? approval.approvalFlow.map(() => createApproverKey())
        : [createApproverKey()];

      setSelectedType(approval.type);
      setSelectedSubType(nextSubType);
      setApproverKeys(nextApproverKeys);

      const values: ApprovalFormState = {
        type: approval.type,
        subType: nextSubType,
        title: approval.title,
        content: approval.content,
        amount: approval.amount,
        urgency: approval.urgency || '普通',
        reason: approval.details?.reason,
        destination: approval.details?.destination,
        items: approval.details?.items,
        ccList: (approval.ccList || [])
          .map((item) => (typeof item.employeeId === 'string' ? item.employeeId : item.employeeId?._id || ''))
          .filter(Boolean),
      };

      nextApproverKeys.forEach((key, index) => {
        const currentNode = approval.approvalFlow[index];
        values[key] = typeof currentNode.approverId === 'string'
          ? currentNode.approverId
          : currentNode.approverId?._id || '';
      });

      if (approval.startDate && approval.endDate) {
        values.dateRange = [dayjs(approval.startDate), dayjs(approval.endDate)];
      }

      form.setFields(
        Object.entries(values).map(([name, value]) => ({
          name,
          value,
        }))
      );
    } catch (error: any) {
      message.error(error.response?.data?.message || '获取审批详情失败');
      navigate('/approvals');
    } finally {
      setInitialLoading(false);
    }
  };

  const handleTypeChange = (type: ApprovalType) => {
    const nextConfig = typeLookup[type];
    const nextSubType = nextConfig.subTypes[0].subType;
    setSelectedType(type);
    setSelectedSubType(nextSubType);
    form.setFieldsValue({
      type,
      subType: nextSubType,
    });
  };

  const handleSubTypeChange = (subType: string) => {
    setSelectedSubType(subType);
    form.setFieldValue('subType', subType);
  };

  const addApprover = () => {
    setApproverKeys((prev) => [...prev, createApproverKey()]);
  };

  const removeApprover = (keyToRemove: string) => {
    if (approverKeys.length === 1) {
      return;
    }

    form.setFieldValue(keyToRemove, undefined);
    setApproverKeys((prev) => prev.filter((key) => key !== keyToRemove));
  };

  const buildApprovalFlow = (values: ApprovalFormState) => {
    return approverKeys
      .map((key, index) => {
        const approverId = values[key];
        if (typeof approverId !== 'string' || !approverId) {
          return null;
        }

        const employee = employees.find((item) => item._id === approverId);
        return {
          nodeId: index + 1,
          nodeName: `审批节点${index + 1}`,
          approverId,
          approverName: employee?.name,
          approverPosition: employee?.position,
          action: '待审批',
          isRequired: true,
        };
      })
      .filter(Boolean);
  };

  const handleSubmit = async (isDraft = false) => {
    try {
      const fieldsToValidate: string[] = ['type', 'subType', 'title', 'content', 'urgency', ...approverKeys];
      if (selectedType === '考勤') {
        fieldsToValidate.push('dateRange');
      }
      if (selectedType === '财务') {
        fieldsToValidate.push('amount');
      }

      await form.validateFields(fieldsToValidate);
      setLoading(true);
      const values = form.getFieldsValue(true) as ApprovalFormState;
      const approvalFlow = buildApprovalFlow(values);
      const ccList = ((values.ccList as string[] | undefined) || []).map((employeeId) => {
        const employee = employees.find((item) => item._id === employeeId);
        return {
          employeeId,
          employeeName: employee?.name,
          readStatus: false,
        };
      });

      let startDate: string | undefined;
      let endDate: string | undefined;
      let duration: number | undefined;

      const dateRange = values.dateRange as [Dayjs, Dayjs] | undefined;
      if (dateRange) {
        startDate = dateRange[0].toISOString();
        endDate = dateRange[1].toISOString();
        duration = dateRange[1].diff(dateRange[0], 'day') + 1;
      }

      const payload = {
        type: values.type,
        subType: values.subType,
        title: values.title,
        content: values.content,
        amount: selectedType === '财务' ? (values.amount as number | undefined) || 0 : 0,
        startDate,
        endDate,
        duration,
        urgency: values.urgency || '普通',
        approvalFlow,
        ccList,
        attachments: [],
        details: {
          reason: values.reason,
          destination: values.destination,
          items: values.items,
        },
        status: isDraft ? '草稿' : '待审批',
      };

      if (approvalId) {
        await api.put(`/approvals/${approvalId}`, payload);
      } else {
        await api.post('/approvals', payload);
      }

      message.success(isDraft ? '保存草稿成功' : '提交成功');
      navigate('/approvals');
    } catch (error: any) {
      message.error(error.response?.data?.message || '提交失败');
    } finally {
      setLoading(false);
    }
  };

  const approverPreview = approverKeys
    .map((key, index) => {
      const employeeId = formValues?.[key];
      const employee = employees.find((item) => item._id === employeeId);
      return employee ? { index, employee } : null;
    })
    .filter(Boolean) as Array<{ index: number; employee: Employee }>;

  return (
    <div>
      <PageHeader
        pill={isEditing ? 'Approval Edit' : 'Approval Form'}
        pillIcon={<FileAddOutlined />}
        title={isEditing ? '编辑审批' : '发起审批'}
        gradientSuffix={selectedType}
        subtitle="保留审批类型差异，但收回到正常表单布局，不再堆大量分类卡片。"
        accent={typeConfig.accent}
        stats={stats}
        actions={(
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/approvals')}>
            返回列表
          </Button>
        )}
      />

      <Form
        form={form}
        layout="vertical"
        initialValues={{
          type: defaultType,
          subType: typeLookup[defaultType].subTypes[0].subType,
          urgency: '普通',
        }}
      >
        <Row gutter={[20, 20]}>
          <Col xs={24} xl={16}>
            <Card
              loading={initialLoading}
              style={{ borderRadius: 20, border: `1px solid ${accent.ring}` }}
            >
              <Space direction="vertical" size={24} style={{ width: '100%' }}>
                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    审批分类
                  </Title>
                  <Paragraph style={{ margin: '8px 0 0', color: shadcnPalette.mutedForeground }}>
                    先选类型，再选一个具体场景，不再展示一整屏分类卡。
                  </Paragraph>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={10}>
                    <Form.Item name="type" label="审批类型" rules={[{ required: true, message: '请选择审批类型' }]}>
                      <Select
                        size="large"
                        value={selectedType}
                        onChange={handleTypeChange}
                        options={approvalTypeConfigs.map((item) => ({
                          value: item.type,
                          label: item.type,
                        }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={14}>
                    <Form.Item name="subType" label="具体场景" rules={[{ required: true, message: '请选择具体场景' }]}>
                      <Select
                        size="large"
                        value={selectedSubType}
                        onChange={handleSubTypeChange}
                        options={typeConfig.subTypes.map((item) => ({
                          value: item.subType,
                          label: item.subType,
                        }))}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Alert
                  type="info"
                  showIcon
                  message={currentScenario.subType}
                  description={currentScenario.summary}
                  style={{ borderRadius: 14 }}
                />

                <Divider style={{ margin: 0 }} />

                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    申请内容
                  </Title>
                  <Paragraph style={{ margin: '8px 0 0', color: shadcnPalette.mutedForeground }}>
                    {typeConfig.summary}
                  </Paragraph>
                </div>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={16}>
                    <Form.Item
                      name="title"
                      label="申请标题"
                      rules={[{ required: true, message: '请输入申请标题' }]}
                    >
                      <Input size="large" placeholder={typeConfig.titlePlaceholder} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="urgency"
                      label="紧急程度"
                      rules={[{ required: true, message: '请选择紧急程度' }]}
                    >
                      <Radio.Group
                        optionType="button"
                        buttonStyle="solid"
                        options={urgencyOptions}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  name="content"
                  label="申请说明"
                  rules={[{ required: true, message: '请输入申请说明' }]}
                >
                  <TextArea rows={5} placeholder={typeConfig.contentPlaceholder} />
                </Form.Item>

                <Row gutter={[16, 0]}>
                  {typeConfig.dateRangeLabel && (
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="dateRange"
                        label={typeConfig.dateRangeLabel}
                        rules={[{ required: true, message: `请选择${typeConfig.dateRangeLabel}` }]}
                      >
                        <RangePicker style={{ width: '100%' }} size="large" />
                      </Form.Item>
                    </Col>
                  )}

                  {typeConfig.amountLabel && (
                    <Col xs={24} md={12}>
                      <Form.Item
                        name="amount"
                        label={typeConfig.amountLabel}
                        rules={[{ required: true, message: `请输入${typeConfig.amountLabel}` }]}
                      >
                        <InputNumber
                          style={{ width: '100%' }}
                          size="large"
                          min={0}
                          precision={2}
                          placeholder={typeConfig.amountPlaceholder}
                          addonBefore="¥"
                        />
                      </Form.Item>
                    </Col>
                  )}
                </Row>

                <Row gutter={[16, 0]}>
                  <Col xs={24} md={12}>
                    <Form.Item name="reason" label={typeConfig.reasonLabel}>
                      <TextArea rows={4} placeholder={typeConfig.reasonPlaceholder} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item name="destination" label={typeConfig.destinationLabel}>
                      <TextArea rows={4} placeholder={typeConfig.destinationPlaceholder} />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item name="items" label={typeConfig.itemsLabel}>
                  <TextArea rows={4} placeholder={typeConfig.itemsPlaceholder} />
                </Form.Item>

                <Form.Item label="附件">
                  <Upload fileList={attachmentList} beforeUpload={() => false}>
                    <Button icon={<UploadOutlined />}>上传附件</Button>
                  </Upload>
                </Form.Item>

                <Divider style={{ margin: 0 }} />

                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    审批流程
                  </Title>
                  <Paragraph style={{ margin: '8px 0 0', color: shadcnPalette.mutedForeground }}>
                    {typeConfig.flowHint}
                  </Paragraph>
                </div>

                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  {approverKeys.map((key, index) => (
                    <Row gutter={[12, 12]} key={key} align="middle">
                      <Col xs={24} md={18}>
                        <Form.Item
                          name={key}
                          label={`审批节点 ${index + 1}`}
                          rules={[{ required: true, message: '请选择审批人' }]}
                          style={{ marginBottom: 0 }}
                        >
                          <Select
                            size="large"
                            showSearch
                            optionFilterProp="label"
                            placeholder="请选择审批人"
                            options={employees.map((employee) => ({
                              value: employee._id,
                              label: employeeLabel(employee),
                            }))}
                          />
                        </Form.Item>
                      </Col>
                      <Col xs={24} md={6}>
                        <Space style={{ width: '100%', justifyContent: 'flex-end' }}>
                          <Button danger disabled={approverKeys.length === 1} onClick={() => removeApprover(key)}>
                            删除
                          </Button>
                        </Space>
                      </Col>
                    </Row>
                  ))}
                </Space>

                <Button
                  type="dashed"
                  icon={<TeamOutlined />}
                  onClick={addApprover}
                  block
                  size="large"
                  style={{ borderRadius: 12 }}
                >
                  添加审批节点
                </Button>

                <Form.Item name="ccList" label="抄送人" style={{ marginBottom: 0 }}>
                  <Select
                    mode="multiple"
                    size="large"
                    showSearch
                    optionFilterProp="label"
                    placeholder="可选"
                    maxTagCount="responsive"
                    options={employees.map((employee) => ({
                      value: employee._id,
                      label: employeeLabel(employee),
                    }))}
                  />
                </Form.Item>
              </Space>
            </Card>
          </Col>

          <Col xs={24} xl={8}>
            <Space direction="vertical" size={20} style={{ width: '100%' }}>
              <Card style={{ borderRadius: 20, border: `1px solid ${accent.ring}` }}>
                <Space direction="vertical" size={14} style={{ width: '100%' }}>
                  <div>
                    <Tag color={typeConfig.accent === 'amber' ? 'gold' : typeConfig.accent === 'emerald' ? 'green' : typeConfig.accent === 'blue' ? 'blue' : 'processing'}>
                      {selectedType}
                    </Tag>
                    <Title level={4} style={{ margin: '10px 0 6px' }}>
                      {selectedSubType}
                    </Title>
                    <Text type="secondary">{currentScenario.summary}</Text>
                  </div>

                  <Divider style={{ margin: 0 }} />

                  <div>
                    <Text strong>填写提醒</Text>
                    <Space direction="vertical" size={8} style={{ marginTop: 10, width: '100%' }}>
                      {typeConfig.tips.map((tip) => (
                        <Space key={tip} align="start">
                          <CheckCircleOutlined style={{ color: accent.base, marginTop: 3 }} />
                          <Text>{tip}</Text>
                        </Space>
                      ))}
                    </Space>
                  </div>

                  <Divider style={{ margin: 0 }} />

                  <div>
                    <Text strong>审批链路预览</Text>
                    <Space direction="vertical" size={10} style={{ marginTop: 10, width: '100%' }}>
                      {approverPreview.length > 0 ? (
                        approverPreview.map(({ index, employee }) => (
                          <div
                            key={`${employee._id}-${index}`}
                            style={{
                              padding: '12px 14px',
                              borderRadius: 12,
                              background: accent.soft,
                              border: `1px solid ${accent.ring}`,
                            }}
                          >
                            <Text strong>{`节点 ${index + 1} · ${employee.name}`}</Text>
                            <div style={{ marginTop: 4, color: shadcnPalette.mutedForeground, fontSize: 12 }}>
                              {employee.position} · {employee.departmentName}
                            </div>
                          </div>
                        ))
                      ) : (
                        <Text type="secondary">选择审批人后在这里预览。</Text>
                      )}
                    </Space>
                  </div>
                </Space>
              </Card>

              <Card style={{ borderRadius: 20 }}>
                <Space direction="vertical" size={12} style={{ width: '100%' }}>
                  <Button
                    size="large"
                    icon={<SaveOutlined />}
                    onClick={() => void handleSubmit(true)}
                    loading={loading}
                    block
                  >
                    保存草稿
                  </Button>
                  <Button
                    type="primary"
                    size="large"
                    icon={<SendOutlined />}
                    onClick={() => void handleSubmit(false)}
                    loading={loading}
                    block
                    style={{ background: accent.base, borderColor: accent.base }}
                  >
                    提交审批
                  </Button>
                </Space>
              </Card>
            </Space>
          </Col>
        </Row>
      </Form>
    </div>
  );
};

export default CreateApproval;
