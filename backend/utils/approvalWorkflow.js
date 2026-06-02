const APPROVAL_STATUSES = Object.freeze({
    DRAFT: '草稿',
    PENDING: '待审批',
    IN_PROGRESS: '审批中',
    APPROVED: '已通过',
    REJECTED: '已驳回',
    WITHDRAWN: '已撤回'
});

const APPROVAL_ACTIONS = Object.freeze({
    INACTIVE: '未开始',
    PENDING: '待审批',
    APPROVED: '同意',
    REJECTED: '驳回',
    TRANSFERRED: '转交'
});

const isActiveApprovalStatus = (status) => (
    status === APPROVAL_STATUSES.PENDING || status === APPROVAL_STATUSES.IN_PROGRESS
);

const normalizeApprovalFlowForStatus = (approvalFlow = [], status = APPROVAL_STATUSES.PENDING) => {
    return approvalFlow.map((node, index) => ({
        ...node,
        nodeId: index + 1,
        nodeName: node.nodeName || `审批节点${index + 1}`,
        action: status === APPROVAL_STATUSES.DRAFT
            ? APPROVAL_ACTIONS.INACTIVE
            : index === 0
                ? APPROVAL_ACTIONS.PENDING
                : APPROVAL_ACTIONS.INACTIVE,
        comment: undefined,
        approvalDate: undefined
    }));
};

const getCurrentPendingNodeIndex = (approval) => {
    if (!approval || !Array.isArray(approval.approvalFlow) || approval.approvalFlow.length === 0) {
        return -1;
    }

    const currentNode = Math.max(0, approval.currentNode || 0);
    const currentFlowNode = approval.approvalFlow[currentNode];

    if (!currentFlowNode || currentFlowNode.action !== APPROVAL_ACTIONS.PENDING) {
        return -1;
    }

    return currentNode;
};

const normalizeApprovalForDisplay = (approvalDoc) => {
    if (!approvalDoc) {
        return approvalDoc;
    }

    const approval = typeof approvalDoc.toObject === 'function'
        ? approvalDoc.toObject()
        : { ...approvalDoc };

    if (!Array.isArray(approval.approvalFlow)) {
        return approval;
    }

    const currentNode = Math.max(0, approval.currentNode || 0);

    approval.approvalFlow = approval.approvalFlow.map((node, index) => {
        if (approval.status === APPROVAL_STATUSES.DRAFT && node.action === APPROVAL_ACTIONS.PENDING) {
            return { ...node, action: APPROVAL_ACTIONS.INACTIVE };
        }

        if (isActiveApprovalStatus(approval.status) && index > currentNode && node.action === APPROVAL_ACTIONS.PENDING) {
            return { ...node, action: APPROVAL_ACTIONS.INACTIVE };
        }

        return node;
    });

    return approval;
};

module.exports = {
    APPROVAL_ACTIONS,
    APPROVAL_STATUSES,
    getCurrentPendingNodeIndex,
    isActiveApprovalStatus,
    normalizeApprovalFlowForStatus,
    normalizeApprovalForDisplay
};
