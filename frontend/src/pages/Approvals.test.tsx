import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, screen, waitFor, within } from '../test/utils';

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockDelete = vi.fn();

vi.mock('../services/api', () => ({
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    delete: (...args: unknown[]) => mockDelete(...args),
    defaults: { headers: { common: {} as Record<string, string> } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

import Approvals from './Approvals';

const statsPayload = {
  allApprovals: 3,
  myApprovals: 2,
  pendingApprovals: 1,
  approvedByMe: 1,
  ccToMe: 0,
};

const approvalListPayload = {
  approvals: [
    {
      _id: 'draft-1',
      approvalNumber: 'HR2026050001',
      type: '人事',
      subType: '转正申请',
      title: '草稿审批',
      content: '草稿内容',
      amount: 0,
      applicantName: '张三',
      applicantDepartment: '人事部',
      status: '草稿',
      urgency: '普通',
      approvalFlow: [{ action: '未开始' }],
      createdAt: '2026-05-19T08:00:00.000Z',
    },
    {
      _id: 'pending-1',
      approvalNumber: 'HR2026050002',
      type: '人事',
      subType: '调岗申请',
      title: '待审批申请',
      content: '待审批内容',
      amount: 0,
      applicantName: '张三',
      applicantDepartment: '人事部',
      status: '待审批',
      urgency: '紧急',
      approvalFlow: [{ action: '待审批' }],
      createdAt: '2026-05-19T08:00:00.000Z',
    },
  ],
  pagination: {
    total: 2,
  },
};

describe('Approvals 页面', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockDelete.mockReset();

    mockGet.mockImplementation((url: string) => {
      if (url === '/approvals/stats/overview') {
        return Promise.resolve({ data: statsPayload });
      }

      if (url === '/approvals') {
        return Promise.resolve({ data: approvalListPayload });
      }

      return Promise.resolve({ data: {} });
    });
  });

  it('全部标签使用 allApprovals，草稿行显示编辑且不显示撤回', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Approvals />);

    await waitFor(() => {
      expect(screen.getByText('全部 (3)')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /我发起的/i }));

    const draftRow = screen.getByText('草稿审批').closest('tr');
    expect(draftRow).not.toBeNull();
    if (!draftRow) {
      throw new Error('draft row not found');
    }

    expect(within(draftRow).getByRole('button', { name: /编辑/i })).toBeInTheDocument();
    expect(within(draftRow).queryByRole('button', { name: /撤回/i })).toBeNull();
  });

  it('待审批行显示撤回但不显示删除，避免流转中误删', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Approvals />);

    await waitFor(() => {
      expect(screen.getByText('待审批申请')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('tab', { name: /我发起的/i }));

    const pendingRow = screen.getByText('待审批申请').closest('tr');
    expect(pendingRow).not.toBeNull();
    if (!pendingRow) {
      throw new Error('pending row not found');
    }

    expect(within(pendingRow).getByRole('button', { name: /撤回/i })).toBeInTheDocument();
    expect(within(pendingRow).queryByRole('button', { name: /删除/i })).toBeNull();
  });
});
