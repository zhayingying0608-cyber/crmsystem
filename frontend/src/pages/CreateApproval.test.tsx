import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, screen, waitFor } from '../test/utils';

const mockGet = vi.fn();
const mockPost = vi.fn();
const mockPut = vi.fn();

vi.mock('../services/api', () => ({
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    post: (...args: unknown[]) => mockPost(...args),
    put: (...args: unknown[]) => mockPut(...args),
    defaults: { headers: { common: {} as Record<string, string> } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

import CreateApproval from './CreateApproval';

const employeeList = {
  employees: [
    { _id: 'emp-1', name: '经理甲', position: '经理', departmentName: '人事部' },
    { _id: 'emp-2', name: '经理乙', position: '主管', departmentName: '行政部' },
  ],
};

const approvalDetail = {
  approval: {
    _id: 'approval-1',
    type: '人事',
    subType: '转正申请',
    title: '编辑中的草稿',
    content: '原始内容',
    amount: 0,
    urgency: '普通',
    status: '草稿',
    approvalFlow: [
      { approverId: 'emp-1' },
      { approverId: 'emp-2' },
    ],
    ccList: [{ employeeId: 'emp-2' }],
    details: {
      reason: '试用期结束',
    },
  },
};

describe('CreateApproval 页面', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockPost.mockReset();
    mockPut.mockReset();

    mockGet.mockImplementation((url: string) => {
      if (url === '/employees') {
        return Promise.resolve({ data: employeeList });
      }

      if (url === '/approvals/approval-1') {
        return Promise.resolve({ data: approvalDetail });
      }

      return Promise.resolve({ data: {} });
    });

    mockPut.mockResolvedValue({ data: { message: '草稿更新成功' } });
    mockPost.mockResolvedValue({ data: { message: '审批创建成功' } });
  });

  it('编辑模式会回填草稿并通过 PUT 更新', async () => {
    const user = userEvent.setup();

    renderWithProviders(<CreateApproval />, { route: '/create-approval?id=approval-1' });

    await waitFor(() => {
      expect(screen.getByDisplayValue('编辑中的草稿')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByDisplayValue('原始内容')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /提交审批/i }));

    await waitFor(() => {
      expect(mockPut).toHaveBeenCalledWith(
        '/approvals/approval-1',
        expect.objectContaining({
          title: '编辑中的草稿',
          status: '待审批',
          type: '人事',
          subType: '转正申请',
        })
      );
    });
    expect(mockPost).not.toHaveBeenCalled();
  });
});
