import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecruit } from '../context/RecruitContext'
import { ArrowLeft, Plus, X, AlertTriangle, Clock } from 'lucide-react'

const stageOptions = [
  { value: '', label: '请选择' },
  { value: '简历筛选', label: '简历筛选' },
  { value: '初试', label: '初试' },
  { value: '复试', label: '复试' },
  { value: 'HR面', label: 'HR面' },
  { value: 'Offer', label: 'Offer' },
]

const typeOptions = [
  { value: '', label: '请选择' },
  { value: '现场', label: '现场' },
  { value: '视频', label: '视频' },
  { value: '电话', label: '电话' },
]

export default function InterviewForm() {
  const navigate = useNavigate()
  const { positions, candidates, createInterview, checkConflict } = useRecruit()

  const [form, setForm] = useState({
    candidateId: '',
    positionId: '',
    stage: '',
    interviewers: [{ name: '', email: '' }],
    scheduledAt: '',
    duration: '',
    location: '',
    meetingLink: '',
    type: '',
  })

  const [saving, setSaving] = useState(false)
  const [conflicts, setConflicts] = useState([])
  const [checkingConflict, setCheckingConflict] = useState(false)

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleInterviewerChange = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.interviewers]
      next[idx] = { ...next[idx], [field]: value }
      return { ...prev, interviewers: next }
    })
  }

  const addInterviewer = () => {
    setForm((prev) => ({
      ...prev,
      interviewers: [...prev.interviewers, { name: '', email: '' }],
    }))
  }

  const removeInterviewer = (idx) => {
    setForm((prev) => ({
      ...prev,
      interviewers: prev.interviewers.filter((_, i) => i !== idx),
    }))
  }

  const buildPayload = () => {
    const candidate = candidates.find((x) => String(x.id) === String(form.candidateId))
    const position = positions.find((x) => String(x.id) === String(form.positionId))
    return {
      ...form,
      duration: form.duration === '' ? 60 : Number(form.duration),
      interviewers: form.interviewers.filter((i) => i.name || i.email),
      candidateName: candidate?.name,
      positionName: position?.name,
    }
  }

  const doSave = async (payload) => {
    setSaving(true)
    try {
      await createInterview(payload)
      navigate('/interviews/calendar')
    } catch (err) {
      console.error(err)
      alert('保存失败：' + (err?.response?.data?.message || err.message || '请检查输入'))
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.candidateId || !form.positionId || !form.stage || !form.scheduledAt) {
      alert('请填写必填项')
      return
    }

    const payload = buildPayload()
    const validInterviewers = payload.interviewers.filter((i) => i.name || i.email)

    if (validInterviewers.length === 0) {
      await doSave(payload)
      return
    }

    setCheckingConflict(true)
    try {
      const res = await checkConflict({
        interviewers: payload.interviewers,
        scheduledAt: form.scheduledAt,
        duration: payload.duration,
      })
      const list = res?.data?.conflicts || []
      if (list.length > 0) {
        setConflicts(list)
        setCheckingConflict(false)
        return
      }

      setConflicts([])
      await doSave(payload)
    } catch (err) {
      console.error(err)
      alert('冲突检测失败：' + (err?.response?.data?.message || err.message || '请重试'))
    } finally {
      setCheckingConflict(false)
    }
  }

  const handleConfirmOverride = async () => {
    const payload = buildPayload()
    setConflicts([])
    await doSave(payload)
  }

  const handleCancelConflict = () => {
    setConflicts([])
  }

  const inputClass =
    'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900">安排面试</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              候选人 <span className="text-red-500">*</span>
            </label>
            <select
              required
              className={inputClass}
              value={form.candidateId}
              onChange={(e) => handleChange('candidateId', e.target.value)}
            >
              <option value="">请选择</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.candidateNo})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              职位 <span className="text-red-500">*</span>
            </label>
            <select
              required
              className={inputClass}
              value={form.positionId}
              onChange={(e) => handleChange('positionId', e.target.value)}
            >
              <option value="">请选择</option>
              {positions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              面试阶段 <span className="text-red-500">*</span>
            </label>
            <select
              required
              className={inputClass}
              value={form.stage}
              onChange={(e) => handleChange('stage', e.target.value)}
            >
              {stageOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              面试类型
            </label>
            <select
              className={inputClass}
              value={form.type}
              onChange={(e) => handleChange('type', e.target.value)}
            >
              {typeOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              面试时间 <span className="text-red-500">*</span>
            </label>
            <input
              type="datetime-local"
              required
              className={inputClass}
              value={form.scheduledAt}
              onChange={(e) => handleChange('scheduledAt', e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              时长（分钟）
            </label>
            <input
              type="number"
              min={1}
              className={inputClass}
              value={form.duration}
              onChange={(e) => handleChange('duration', e.target.value)}
              placeholder="60"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              面试地点
            </label>
            <input
              className={inputClass}
              value={form.location}
              onChange={(e) => handleChange('location', e.target.value)}
              placeholder="例如：会议室 A"
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-700">
              会议链接
            </label>
            <input
              className={inputClass}
              value={form.meetingLink}
              onChange={(e) => handleChange('meetingLink', e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700">
              面试官
            </label>
            <button
              type="button"
              onClick={addInterviewer}
              className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-200"
            >
              <Plus className="h-3 w-3" />
              添加面试官
            </button>
          </div>
          <div className="space-y-2">
            {form.interviewers.map((interviewer, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  className={inputClass}
                  placeholder="姓名"
                  value={interviewer.name}
                  onChange={(e) =>
                    handleInterviewerChange(idx, 'name', e.target.value)
                  }
                />
                <input
                  className={inputClass}
                  placeholder="邮箱"
                  value={interviewer.email}
                  onChange={(e) =>
                    handleInterviewerChange(idx, 'email', e.target.value)
                  }
                />
                {form.interviewers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeInterviewer(idx)}
                    className="rounded p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={saving || checkingConflict}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {checkingConflict ? '检测冲突中...' : saving ? '保存中...' : '保存'}
          </button>
        </div>
      </form>

      {conflicts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
            <div className="px-6 py-4 border-b border-amber-100 bg-amber-50">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-amber-100 text-amber-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-base font-bold text-amber-900">面试官时间冲突</div>
                  <div className="text-sm text-amber-700 mt-0.5">
                    检测到以下面试官在该时段已有安排
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-3 max-h-80 overflow-y-auto">
              {conflicts.map((cf, idx) => (
                <div
                  key={cf.interviewId || idx}
                  className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                >
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-gray-400" />
                    <span className="text-sm font-medium text-gray-900">
                      {new Date(cf.scheduledAt).toLocaleString('zh-CN')}
                      {cf.duration && <span className="text-gray-500 ml-1">({cf.duration}分钟)</span>}
                    </span>
                  </div>
                  <div className="mt-2 text-sm text-gray-700">
                    候选人: <span className="font-medium">{cf.candidateName || cf.interviewNo}</span>
                  </div>
                  {cf.stage && (
                    <div className="text-sm text-gray-700">阶段: {cf.stage}</div>
                  )}
                  {cf.conflictingInterviewers && cf.conflictingInterviewers.length > 0 && (
                    <div className="mt-2">
                      <div className="text-xs text-gray-500">冲突面试官:</div>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {cf.conflictingInterviewers.map((i, iIdx) => (
                          <span
                            key={iIdx}
                            className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
                          >
                            {i.name || i.email}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="text-xs text-gray-500 pt-1">
                您可以调整面试时间或更换面试官，也可以选择仍要保存。
              </div>
            </div>
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelConflict}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
              >
                返回修改
              </button>
              <button
                type="button"
                onClick={handleConfirmOverride}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
              >
                仍要保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
