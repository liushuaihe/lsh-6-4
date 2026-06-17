import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  ArrowLeft, 
  Edit2, 
  Send, 
  BookOpen, 
  FileText, 
  Briefcase,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Download,
  Plus,
  Trash2,
  X,
  Wallet,
  Receipt,
  Banknote,
  ChevronUp
} from 'lucide-react';
import { api } from '../api/client.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { StatusBadge } from '../components/StatusBadge.js';
import { 
  formatDate, 
  formatDateTime,
  getAchievementTypeLabel, 
  getMemberRoleLabel,
  getPatentTypeLabel,
  getPatentStatusLabel,
  getProjectLevelLabel,
  getProjectStatusLabel,
  getExpenseCategoryLabel,
  getReimbursementStatusLabel,
  getReimbursementStatusColor,
  formatAmount
} from '../utils/format.js';
import type { 
  Achievement, 
  ReviewLog, 
  ExpenseItem, 
  FundingProject,
  ExpenseCategory,
  CreateExpenseItemRequest
} from '../../shared/types.js';

const expenseCategoryOptions: { value: ExpenseCategory; label: string }[] = [
  { value: 'equipment', label: '设备费' },
  { value: 'materials', label: '材料费' },
  { value: 'travel', label: '差旅费' },
  { value: 'conference', label: '会议费' },
  { value: 'publication', label: '出版/文献/信息传播/知识产权事务费' },
  { value: 'laboratory', label: '实验室测试化验加工费' },
  { value: 'consulting', label: '专家咨询费' },
  { value: 'other', label: '其他支出' },
];

export default function AchievementDetail() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuthStore();
  const [achievement, setAchievement] = useState<Achievement | null>(null);
  const [reviewLogs, setReviewLogs] = useState<ReviewLog[]>([]);
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [fundingProjects, setFundingProjects] = useState<FundingProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitConfirm, setSubmitConfirm] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    fundingProjectId: '',
    fundingProjectName: '',
    category: 'materials' as ExpenseCategory,
    amount: '',
    description: '',
    expenseDate: '',
    invoiceNumber: ''
  });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [data, logs, expenseData, projectData] = await Promise.all([
        api.achievements.getById(id),
        api.reviews.getHistory(id),
        api.achievements.getExpenses(id),
        api.achievements.getFundingProjects()
      ]);
      setAchievement(data);
      setReviewLogs(logs);
      setExpenses(expenseData);
      setFundingProjects(projectData);
      if (data.fundingProjectId) {
        setExpenseForm(prev => ({
          ...prev,
          fundingProjectId: data.fundingProjectId || '',
          fundingProjectName: data.fundingProjectName || ''
        }));
      }
    } catch (error: any) {
      alert(error.message || '加载失败');
      navigate('/achievements');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!id) return;
    try {
      await api.achievements.submitForReview(id);
      setSubmitConfirm(false);
      loadData();
    } catch (error: any) {
      alert(error.message || '提交失败');
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'paper': return BookOpen;
      case 'patent': return FileText;
      case 'project': return Briefcase;
      default: return FileText;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'paper': return 'bg-blue-50 text-blue-600';
      case 'patent': return 'bg-sky-50 text-sky-600';
      case 'project': return 'bg-emerald-50 text-emerald-600';
      default: return 'bg-slate-50 text-slate-600';
    }
  };

  const canEdit = () => {
    if (!achievement || !user) return false;
    if (user.role === 'admin' || user.role === 'advisor') return true;
    return achievement.submitterId === user.id && achievement.status === 'draft';
  };

  const canSubmit = () => {
    if (!achievement || !user) return false;
    return achievement.submitterId === user.id && achievement.status === 'draft';
  };

  const canManageExpenses = () => {
    if (!achievement || !user) return false;
    if (user.role === 'admin' || user.role === 'advisor') return true;
    return achievement.submitterId === user.id;
  };

  const canEditExpense = (expense: ExpenseItem) => {
    if (!user) return false;
    if (user.role === 'admin' || user.role === 'advisor') return true;
    return expense.reimbursementStatus === 'not_submitted' || expense.reimbursementStatus === 'rejected';
  };

  const handleAddExpense = () => {
    setExpenseForm({
      fundingProjectId: achievement?.fundingProjectId || '',
      fundingProjectName: achievement?.fundingProjectName || '',
      category: 'materials',
      amount: '',
      description: '',
      expenseDate: '',
      invoiceNumber: ''
    });
    setShowExpenseModal(true);
  };

  const handleExpenseFormChange = (field: string, value: any) => {
    if (field === 'fundingProjectId') {
      const project = fundingProjects.find(p => p.id === value);
      setExpenseForm(prev => ({
        ...prev,
        fundingProjectId: value,
        fundingProjectName: project?.name || ''
      }));
    } else {
      setExpenseForm(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleCreateExpense = async () => {
    if (!id || !expenseForm.fundingProjectId || !expenseForm.amount || 
        !expenseForm.description || !expenseForm.expenseDate) {
      alert('请填写必要的费用信息');
      return;
    }

    try {
      const data: CreateExpenseItemRequest = {
        achievementId: id,
        fundingProjectId: expenseForm.fundingProjectId,
        fundingProjectName: expenseForm.fundingProjectName,
        category: expenseForm.category,
        amount: parseFloat(expenseForm.amount),
        description: expenseForm.description,
        expenseDate: expenseForm.expenseDate,
        invoiceNumber: expenseForm.invoiceNumber || undefined
      };
      await api.achievements.createExpense(data);
      setShowExpenseModal(false);
      loadData();
    } catch (error: any) {
      alert(error.message || '创建费用明细失败');
    }
  };

  const handleDeleteExpense = async (expenseId: string) => {
    if (!confirm('确定要删除这条费用明细吗？')) return;
    try {
      await api.achievements.deleteExpense(expenseId);
      loadData();
    } catch (error: any) {
      alert(error.message || '删除失败');
    }
  };

  const handleSubmitExpenseForReimbursement = async (expenseId: string) => {
    if (!confirm('确定要提交这条费用的报销申请吗？')) return;
    try {
      await api.achievements.submitExpenseForReimbursement(expenseId);
      loadData();
    } catch (error: any) {
      alert(error.message || '提交失败');
    }
  };

  const getTotalExpenses = () => {
    return expenses.reduce((sum, e) => sum + e.amount, 0);
  };

  const getTotalReimbursed = () => {
    return expenses
      .filter(e => e.reimbursementStatus === 'completed' || e.reimbursementStatus === 'approved')
      .reduce((sum, e) => sum + e.amount, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  if (!achievement) return null;

  const TypeIcon = getTypeIcon(achievement.type);

  const InfoRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="flex items-start gap-4 py-3 border-b border-slate-100 last:border-0">
      <span className="text-slate-500 w-32 flex-shrink-0">{label}</span>
      <span className="text-slate-800">{value || '-'}</span>
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/achievements')}
          className="flex items-center gap-2 text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          返回列表
        </button>
        <div className="flex items-center gap-3">
          {canEdit() && (
            <button
              onClick={() => navigate(`/achievements/${id}/edit`)}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
            >
              <Edit2 size={16} />
              编辑
            </button>
          )}
          {canSubmit() && (
            <button
              onClick={() => setSubmitConfirm(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:from-emerald-600 hover:to-teal-700"
            >
              <Send size={16} />
              提交审核
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <div className="flex items-start gap-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 ${getTypeColor(achievement.type)}`}>
              <TypeIcon size={28} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-slate-800 truncate">{achievement.title}</h1>
                <StatusBadge status={achievement.status} />
              </div>
              <div className="flex items-center gap-6 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <FileText size={14} />
                  {getAchievementTypeLabel(achievement.type)}
                </span>
                <span className="flex items-center gap-1">
                  <User size={14} />
                  提交人：{achievement.submitterName}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar size={14} />
                  创建于 {formatDate(achievement.createdAt)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-50 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">基本信息</h3>
              <div className="space-y-1">
                <InfoRow label="成果类型" value={getAchievementTypeLabel(achievement.type)} />
                <InfoRow label="提交人" value={achievement.submitterName} />
                <InfoRow label="创建时间" value={formatDateTime(achievement.createdAt)} />
                <InfoRow label="更新时间" value={formatDateTime(achievement.updatedAt)} />
                {achievement.submittedAt && (
                  <InfoRow label="提交时间" value={formatDateTime(achievement.submittedAt)} />
                )}
                {achievement.approvedAt && (
                  <InfoRow label="归档时间" value={formatDateTime(achievement.approvedAt)} />
                )}
                {achievement.reviewedByName && (
                  <InfoRow label="审核人" value={achievement.reviewedByName} />
                )}
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-5">
              <h3 className="text-lg font-semibold text-slate-800 mb-4">参与成员</h3>
              <div className="space-y-3">
                {achievement.members.map((member, index) => (
                  <div key={member.id} className="flex items-center gap-3 p-3 bg-white rounded-lg">
                    <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-semibold">
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-slate-800">{member.userName}</p>
                      <p className="text-sm text-slate-500">{getMemberRoleLabel(member.role)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 bg-slate-50 rounded-xl p-5">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">详细信息</h3>
            <div className="space-y-1">
              {achievement.type === 'paper' && (
                <>
                  <InfoRow label="期刊名称" value={achievement.paperJournal} />
                  <InfoRow label="发表日期" value={formatDate(achievement.publicationDate)} />
                  <InfoRow label="卷号" value={achievement.paperVolume} />
                  <InfoRow label="期号" value={achievement.paperIssue} />
                  <InfoRow label="页码" value={achievement.paperPages} />
                  <InfoRow label="DOI" value={achievement.paperDoi} />
                  {achievement.paperCitation && (
                    <div className="flex items-start gap-4 py-3">
                      <span className="text-slate-500 w-32 flex-shrink-0">引用格式</span>
                      <span className="text-slate-800 font-mono text-sm bg-white p-3 rounded-lg flex-1">
                        {achievement.paperCitation}
                      </span>
                    </div>
                  )}
                </>
              )}

              {achievement.type === 'patent' && (
                <>
                  <InfoRow label="专利号" value={achievement.patentNumber} />
                  <InfoRow label="专利类型" value={getPatentTypeLabel(achievement.patentType)} />
                  <InfoRow label="申请日期" value={formatDate(achievement.patentApplicationDate)} />
                  <InfoRow label="授权日期" value={formatDate(achievement.patentGrantDate)} />
                  <InfoRow label="当前状态" value={getPatentStatusLabel(achievement.patentStatus)} />
                </>
              )}

              {achievement.type === 'project' && (
                <>
                  <InfoRow label="项目编号" value={achievement.projectNumber} />
                  <InfoRow label="项目来源" value={achievement.projectSource} />
                  <InfoRow label="项目级别" value={getProjectLevelLabel(achievement.projectLevel)} />
                  <InfoRow label="开始日期" value={formatDate(achievement.projectStartDate)} />
                  <InfoRow label="结束日期" value={formatDate(achievement.projectEndDate)} />
                  <InfoRow label="资助金额" value={achievement.projectFunding ? `${achievement.projectFunding} 万元` : '-'} />
                  <InfoRow label="项目状态" value={getProjectStatusLabel(achievement.projectStatus)} />
                </>
              )}
            </div>
          </div>

          <div className="mt-6 bg-slate-50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
                <Wallet size={20} />
                经费与报销管理
              </h3>
              {canManageExpenses() && (
                <button
                  onClick={handleAddExpense}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium"
                >
                  <Plus size={18} />
                  添加费用明细
                </button>
              )}
            </div>

            {achievement.fundingProjectId && (
              <div className="mb-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-sm font-semibold text-blue-800 mb-1">
                  {achievement.fundingProjectName}
                </p>
                <p className="text-xs text-blue-600">
                  关联科研项目：
                  {fundingProjects.find(p => p.id === achievement.fundingProjectId)?.projectNumber}
                </p>
              </div>
            )}

            {expenses.length > 0 ? (
              <>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div className="bg-white rounded-xl p-4">
                    <p className="text-xs text-slate-500 mb-1">费用总笔数</p>
                    <p className="text-xl font-bold text-slate-800">{expenses.length}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4">
                    <p className="text-xs text-slate-500 mb-1">费用总金额</p>
                    <p className="text-xl font-bold text-slate-800">{formatAmount(getTotalExpenses())}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4">
                    <p className="text-xs text-slate-500 mb-1">已报销金额</p>
                    <p className="text-xl font-bold text-emerald-600">{formatAmount(getTotalReimbursed())}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4">
                    <p className="text-xs text-slate-500 mb-1">待报销金额</p>
                    <p className="text-xl font-bold text-amber-600">
                      {formatAmount(getTotalExpenses() - getTotalReimbursed())}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-3 px-4 font-medium text-slate-500">费用类别</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500">金额</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500">发生日期</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500">描述</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500">发票号</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500">报销状态</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-500">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {expenses.map((expense) => (
                        <tr key={expense.id} className="border-b border-slate-100 hover:bg-white">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <Receipt size={14} className="text-slate-400" />
                              <span className="text-slate-800">{getExpenseCategoryLabel(expense.category)}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800">
                            {formatAmount(expense.amount)}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{formatDate(expense.expenseDate)}</td>
                          <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={expense.description}>
                            {expense.description}
                          </td>
                          <td className="py-3 px-4 text-slate-500">{expense.invoiceNumber || '-'}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getReimbursementStatusColor(expense.reimbursementStatus)}`}>
                              {getReimbursementStatusLabel(expense.reimbursementStatus)}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {(expense.reimbursementStatus === 'not_submitted' || expense.reimbursementStatus === 'rejected') && 
                               canEditExpense(expense) && (
                                <button
                                  onClick={() => handleSubmitExpenseForReimbursement(expense.id)}
                                  className="text-emerald-600 hover:text-emerald-700 text-xs font-medium"
                                >
                                  提交报销
                                </button>
                              )}
                              {canEditExpense(expense) && (
                                <button
                                  onClick={() => handleDeleteExpense(expense.id)}
                                  className="text-rose-600 hover:text-rose-700 text-xs font-medium flex items-center gap-1"
                                >
                                  <Trash2 size={12} />
                                  删除
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl">
                <Banknote size={40} className="text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">暂无费用明细记录</p>
                {canManageExpenses() && (
                  <p className="text-slate-400 text-xs mt-1">点击"添加费用明细"开始录入相关费用</p>
                )}
              </div>
            )}
          </div>

          {achievement.reviewComment && (
            <div className={`mt-6 rounded-xl p-5 ${
              achievement.status === 'rejected' ? 'bg-rose-50 border border-rose-200' : 'bg-emerald-50 border border-emerald-200'
            }`}>
              <div className="flex items-center gap-2 mb-2">
                {achievement.status === 'rejected' ? (
                  <XCircle size={20} className="text-rose-500" />
                ) : (
                  <CheckCircle2 size={20} className="text-emerald-500" />
                )}
                <h3 className={`font-semibold ${
                  achievement.status === 'rejected' ? 'text-rose-800' : 'text-emerald-800'
                }`}>
                  {achievement.status === 'rejected' ? '退回意见' : '审核意见'}
                </h3>
              </div>
              <p className={`text-sm ${
                achievement.status === 'rejected' ? 'text-rose-700' : 'text-emerald-700'
              }`}>
                {achievement.reviewComment}
              </p>
              <p className={`text-xs mt-2 ${
                achievement.status === 'rejected' ? 'text-rose-500' : 'text-emerald-500'
              }`}>
                审核人：{achievement.reviewedByName} · {formatDateTime(achievement.approvedAt)}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <MessageSquare size={20} className="text-blue-500" />
            审核历史
          </h3>
        </div>
        <div className="p-6">
          {reviewLogs.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Clock size={48} className="mx-auto mb-3 text-slate-300" />
              <p>暂无审核记录</p>
            </div>
          ) : (
            <div className="relative">
              <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-200" />
              <div className="space-y-6">
                {reviewLogs.map((log, index) => (
                  <div key={log.id} className="relative flex gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      log.action === 'submitted' ? 'bg-blue-100 text-blue-600' :
                      log.action === 'approved' ? 'bg-emerald-100 text-emerald-600' :
                      'bg-rose-100 text-rose-600'
                    }`}>
                      {log.action === 'submitted' ? <Send size={14} /> :
                       log.action === 'approved' ? <CheckCircle2 size={14} /> :
                       <XCircle size={14} />}
                    </div>
                    <div className="flex-1 pb-6">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-slate-800">{log.reviewerName}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          log.action === 'submitted' ? 'bg-blue-100 text-blue-700' :
                          log.action === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                          'bg-rose-100 text-rose-700'
                        }`}>
                          {log.action === 'submitted' ? '提交审核' :
                           log.action === 'approved' ? '审核通过' :
                           '审核退回'}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mb-1">{log.comment}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(log.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {submitConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">提交审核</h3>
            <p className="text-slate-600 mb-6">确定要将这条成果提交审核吗？提交后将无法编辑，需等待导师审核。</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setSubmitConfirm(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
              >
                确认提交
              </button>
            </div>
          </div>
        </div>
      )}

      {showExpenseModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-xl w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-slate-800">添加费用明细</h3>
              <button
                onClick={() => setShowExpenseModal(false)}
                className="p-2 text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  资金来源（科研项目） <span className="text-rose-500">*</span>
                </label>
                <select
                  value={expenseForm.fundingProjectId}
                  onChange={(e) => handleExpenseFormChange('fundingProjectId', e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">请选择资金来源</option>
                  {fundingProjects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name}（{p.projectNumber}） - 剩余：{formatAmount((p.totalFunding - p.usedFunding) * 10000)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  费用类别 <span className="text-rose-500">*</span>
                </label>
                <select
                  value={expenseForm.category}
                  onChange={(e) => handleExpenseFormChange('category', e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {expenseCategoryOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  金额（元） <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  value={expenseForm.amount}
                  onChange={(e) => handleExpenseFormChange('amount', e.target.value)}
                  placeholder="请输入费用金额"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                  step="0.01"
                  min="0"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  发生日期 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={expenseForm.expenseDate}
                  onChange={(e) => handleExpenseFormChange('expenseDate', e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  费用说明 <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={expenseForm.description}
                  onChange={(e) => handleExpenseFormChange('description', e.target.value)}
                  placeholder="请简要描述费用用途"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  发票号码（可选）
                </label>
                <input
                  type="text"
                  value={expenseForm.invoiceNumber}
                  onChange={(e) => handleExpenseFormChange('invoiceNumber', e.target.value)}
                  placeholder="请输入发票号码"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowExpenseModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                onClick={handleCreateExpense}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                确认添加
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
