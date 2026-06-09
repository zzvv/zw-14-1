import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRecruit } from '../context/RecruitContext'
import { ChevronLeft, ChevronRight, Plus, X, Clock, MapPin, Users, Briefcase, User, Calendar, CalendarDays } from 'lucide-react'

const HOUR_HEIGHT = 64
const START_HOUR = 8
const END_HOUR = 22

const statusBadge = {
  待面试: 'bg-blue-100 text-blue-700 border-blue-200',
  已完成: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  已取消: 'bg-gray-100 text-gray-500 border-gray-200',
  已改期: 'bg-amber-100 text-amber-700 border-amber-200',
}

const statusBarColor = {
  待面试: 'bg-blue-500',
  已完成: 'bg-emerald-500',
  已取消: 'bg-gray-400',
  已改期: 'bg-amber-500',
}

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
}

function formatTime(d) {
  if (!d) return ''
  const date = new Date(d)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

function formatFullTime(d) {
  if (!d) return ''
  return new Date(d).toLocaleString('zh-CN')
}

function isSameDay(a, b) {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

function startOfDay(d) {
  const date = new Date(d)
  date.setHours(0, 0, 0, 0)
  return date
}

function addDays(d, n) {
  const date = new Date(d)
  date.setDate(date.getDate() + n)
  return date
}

function startOfWeek(d) {
  const date = startOfDay(d)
  const day = date.getDay()
  const diff = (day === 0 ? -6 : 1 - day)
  return addDays(date, diff)
}

function getWeekDays(d) {
  const start = startOfWeek(d)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

function getMinutesFromStart(d) {
  const date = new Date(d)
  return date.getHours() * 60 + date.getMinutes() - START_HOUR * 60
}

export default function InterviewCalendar() {
  const navigate = useNavigate()
  const { positions, candidates, interviews, loading, fetchInterviews } = useRecruit()

  const [viewMode, setViewMode] = useState('week')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [selectedInterview, setSelectedInterview] = useState(null)

  useEffect(() => {
    fetchInterviews()
  }, [fetchInterviews])

  const weekDays = useMemo(() => getWeekDays(currentDate), [currentDate])
  const dayViewDate = useMemo(() => startOfDay(currentDate), [currentDate])

  const getCandidateName = (candidateId) => {
    const c = candidates.find((x) => String(x.id) === String(candidateId))
    return c?.name || '-'
  }

  const getPositionName = (positionId) => {
    const p = positions.find((x) => String(x.id) === String(positionId))
    return p?.name || '-'
  }

  const navigatePrev = () => {
    if (viewMode === 'day') {
      setCurrentDate(addDays(currentDate, -1))
    } else {
      setCurrentDate(addDays(currentDate, -7))
    }
  }

  const navigateNext = () => {
    if (viewMode === 'day') {
      setCurrentDate(addDays(currentDate, 1))
    } else {
      setCurrentDate(addDays(currentDate, 7))
    }
  }

  const goToday = () => {
    setCurrentDate(new Date())
  }

  const renderTitle = () => {
    if (viewMode === 'day') {
      return formatDate(currentDate)
    }
    const start = weekDays[0]
    const end = weekDays[6]
    return `${formatDate(start)} - ${formatDate(end)}`
  }

  const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i)

  const getInterviewsForDay = (date) => {
    return interviews.filter((iv) => isSameDay(iv.scheduledAt, date))
  }

  const computeEventStyle = (iv) => {
    const startMin = Math.max(0, getMinutesFromStart(iv.scheduledAt))
    const duration = Number(iv.duration) || 60
    const endMin = Math.min((END_HOUR - START_HOUR) * 60, startMin + duration)
    const top = (startMin / 60) * HOUR_HEIGHT
    const height = Math.max(24, ((endMin - startMin) / 60) * HOUR_HEIGHT - 4)
    return { top, height }
  }

  const renderEvent = (iv) => {
    const { top, height } = computeEventStyle(iv)
    const status = iv.status || '待面试'
    return (
      <div
        key={iv.id}
        onClick={(e) => {
          e.stopPropagation()
          setSelectedInterview(iv)
        }}
        style={{ top, height }}
        className={`absolute left-1 right-1 rounded-md border cursor-pointer overflow-hidden shadow-sm hover:shadow-md transition-shadow ${
          statusBadge[status] || 'bg-slate-100 text-slate-700 border-slate-200'
        }`}
      >
        <div className={`absolute left-0 top-0 bottom-0 w-1 ${statusBarColor[status] || 'bg-slate-400'}`} />
        <div className="pl-2 pr-1 py-1 text-xs leading-tight">
          <div className="font-semibold truncate">
            {formatTime(iv.scheduledAt)} · {getCandidateName(iv.candidateId)}
          </div>
          <div className="truncate opacity-80">
            {iv.stage} · {getPositionName(iv.positionId)}
          </div>
          {iv.interviewers && iv.interviewers.length > 0 && height > 56 && (
            <div className="truncate opacity-75 mt-0.5">
              面试官: {iv.interviewers.map((i) => i.name).filter(Boolean).join('、')}
            </div>
          )}
        </div>
      </div>
    )
  }

  const renderDayColumn = (date) => {
    const dayInterviews = getInterviewsForDay(date)
    const isToday = isSameDay(date, new Date())
    const dayOfWeek = ['日', '一', '二', '三', '四', '五', '六'][date.getDay()]
    return (
      <div key={date.toISOString()} className="flex-1 border-l border-gray-200 relative min-w-0">
        <div
          className={`text-center py-2 border-b border-gray-200 ${
            isToday ? 'bg-indigo-50' : 'bg-gray-50'
          }`}
        >
          <div className="text-xs text-gray-500">周{dayOfWeek}</div>
          <div
            className={`text-sm font-medium ${
              isToday ? 'text-indigo-600' : 'text-gray-900'
            }`}
          >
            {date.getDate()}
            {isToday && <span className="ml-1 text-xs">今天</span>}
          </div>
        </div>
        <div className="relative" style={{ height: (END_HOUR - START_HOUR) * HOUR_HEIGHT }}>
          {hours.map((h, idx) => (
            <div
              key={h}
              style={{ height: HOUR_HEIGHT }}
              className={`border-b border-gray-100 ${
                idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'
              }`}
            />
          ))}
          {dayInterviews.map(renderEvent)}
        </div>
      </div>
    )
  }

  const renderTimeColumn = () => (
    <div className="w-14 shrink-0 border-r border-gray-200 bg-gray-50">
      <div className="h-14 border-b border-gray-200" />
      <div>
        {hours.map((h) => (
          <div
            key={h}
            style={{ height: HOUR_HEIGHT }}
            className="border-b border-gray-100 pr-2 -mt-2 text-right text-xs text-gray-400"
          >
            {String(h).padStart(2, '0')}:00
          </div>
        ))}
      </div>
    </div>
  )

  const renderDetailModal = () => {
    if (!selectedInterview) return null
    const iv = selectedInterview
    const status = iv.status || '待面试'
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
        onClick={() => setSelectedInterview(null)}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className={`px-6 py-4 border-b border-gray-100 ${statusBadge[status] || 'bg-gray-50'}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs opacity-75">面试详情</div>
                <div className="text-lg font-bold">{getCandidateName(iv.candidateId)}</div>
              </div>
              <button
                onClick={() => setSelectedInterview(null)}
                className="rounded-lg p-1.5 hover:bg-white/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <Briefcase className="h-4 w-4 text-gray-400" />
              <div>
                <div className="text-xs text-gray-500">应聘职位</div>
                <div className="font-medium text-gray-900">{getPositionName(iv.positionId)}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Calendar className="h-4 w-4 text-gray-400" />
              <div>
                <div className="text-xs text-gray-500">面试阶段</div>
                <div className="font-medium text-gray-900">{iv.stage || '-'}</div>
              </div>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <Clock className="h-4 w-4 text-gray-400" />
              <div>
                <div className="text-xs text-gray-500">面试时间</div>
                <div className="font-medium text-gray-900">
                  {formatFullTime(iv.scheduledAt)}
                  {iv.duration && <span className="ml-2 text-gray-500">({iv.duration} 分钟)</span>}
                </div>
              </div>
            </div>
            {(iv.location || iv.meetingLink) && (
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="h-4 w-4 text-gray-400" />
                <div>
                  <div className="text-xs text-gray-500">地点 / 链接</div>
                  <div className="font-medium text-gray-900">
                    {iv.meetingLink ? (
                      <a
                        href={iv.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline"
                      >
                        {iv.location || '会议链接'}
                      </a>
                    ) : (
                      iv.location || '-'
                    )}
                  </div>
                </div>
              </div>
            )}
            {iv.type && (
              <div className="flex items-center gap-3 text-sm">
                <User className="h-4 w-4 text-gray-400" />
                <div>
                  <div className="text-xs text-gray-500">面试类型</div>
                  <div className="font-medium text-gray-900">{iv.type}</div>
                </div>
              </div>
            )}
            {iv.interviewers && iv.interviewers.length > 0 && (
              <div className="flex items-start gap-3 text-sm">
                <Users className="h-4 w-4 text-gray-400 mt-0.5" />
                <div>
                  <div className="text-xs text-gray-500">面试官</div>
                  <div className="font-medium text-gray-900 space-y-0.5">
                    {iv.interviewers.map((i, idx) => (
                      <div key={idx}>
                        {i.name}
                        {i.email && <span className="text-gray-500 ml-2">({i.email})</span>}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div className="pt-2">
              <div className="text-xs text-gray-500 mb-1">状态</div>
              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                  statusBadge[status] || 'bg-gray-100 text-gray-700'
                }`}
              >
                {status}
              </span>
            </div>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
            <button
              onClick={() => setSelectedInterview(null)}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              关闭
            </button>
            <button
              onClick={() => {
                setSelectedInterview(null)
                navigate('/interviews/new')
              }}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 inline-flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              新建面试
            </button>
          </div>
        </div>
      </div>
    )
  }

  const pendingCount = interviews.filter((iv) => iv.status === '待面试' || !iv.status).length
  const completedCount = interviews.filter((iv) => iv.status === '已完成').length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">面试排期</h1>
          <p className="text-sm text-gray-500 mt-1">
            待面试 <span className="font-semibold text-blue-600">{pendingCount}</span> 场 · 已完成{' '}
            <span className="font-semibold text-emerald-600">{completedCount}</span> 场
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 overflow-hidden bg-white">
            <button
              onClick={() => setViewMode('day')}
              className={`px-3 py-2 text-sm font-medium transition-colors inline-flex items-center gap-1.5 ${
                viewMode === 'day'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <CalendarDays className="h-4 w-4" />
              日视图
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-2 text-sm font-medium transition-colors inline-flex items-center gap-1.5 ${
                viewMode === 'week'
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <Calendar className="h-4 w-4" />
              周视图
            </button>
          </div>
          <button
            onClick={() => navigate('/interviews/new')}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            安排面试
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50/50">
          <div className="flex items-center gap-1">
            <button
              onClick={navigatePrev}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={goToday}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-700 border border-gray-200 bg-white hover:bg-gray-50"
            >
              今天
            </button>
            <button
              onClick={navigateNext}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="text-base font-semibold text-gray-900">{renderTitle()}</div>
          <div className="w-[140px]" />
        </div>

        <div className="overflow-x-auto">
          {loading && interviews.length === 0 ? (
            <div className="py-16 text-center text-gray-500">加载中...</div>
          ) : (
            <div className="flex min-w-[800px]">
              {renderTimeColumn()}
              <div className="flex-1 flex">
                {viewMode === 'day'
                  ? renderDayColumn(dayViewDate)
                  : weekDays.map(renderDayColumn)}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 px-4 py-3 border-t border-gray-200 bg-gray-50/50 text-xs text-gray-600">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500" />
            待面试
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500" />
            已完成
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500" />
            已改期
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-gray-400" />
            已取消
          </div>
          <div className="ml-auto text-gray-400">点击面试卡片查看详情</div>
        </div>
      </div>

      {renderDetailModal()}
    </div>
  )
}
