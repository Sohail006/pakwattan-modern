import ExcelJS from 'exceljs'
import type { AttendanceRegisterReport, AttendanceRegisterRow } from '@/lib/api/attendanceRegister'

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const BRAND = 'FF184A32'
const BRAND_SOFT = 'FFF0F9F4'
const HEADER_TEXT = 'FFFFFFFF'
const LINE = 'FFD7E3DC'
const TEXT = 'FF1F2937'
const MUTED = 'FF6B7280'

const MARK_FILL: Record<string, string> = {
  P: 'FFD1FAE5',
  L: 'FFFEF3C7',
  A: 'FFFFE4E6',
  Leave: 'FFE0F2FE',
  Open: 'FFFFEDD5',
  Pending: 'FFFFEDD5',
  Rejected: 'FFF3F4F6',
  '—': 'FFF9FAFB',
}

const MARK_FONT: Record<string, string> = {
  P: 'FF065F46',
  L: 'FF92400E',
  A: 'FF9F1239',
  Leave: 'FF075985',
  Open: 'FF9A3412',
  Pending: 'FF9A3412',
  Rejected: 'FF374151',
  '—': 'FF9CA3AF',
}

function formatDate(ymd?: string | null) {
  if (!ymd) return '—'
  const [year, month, day] = ymd.split('-').map(Number)
  if (!year || !month || !day) return ymd
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function formatDayHeader(ymd: string, includeYear: boolean) {
  const [year, month, day] = ymd.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const label = date.toLocaleDateString('en-PK', {
    day: '2-digit',
    month: 'short',
    year: includeYear ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
  const weekday = WEEKDAYS[date.getUTCDay()]?.slice(0, 3) || ''
  return weekday ? `${label}\n${weekday}` : label
}

function formatFirstLogin(row: AttendanceRegisterRow) {
  if (row.firstLoginStatus === 'never') return 'Never'
  if (row.firstLoginStatus === 'unknown' || !row.firstLoginAt) return '—'
  const date = new Date(row.firstLoginAt.endsWith('Z') ? row.firstLoginAt : `${row.firstLoginAt}Z`)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-PK', {
    timeZone: 'Asia/Karachi',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function dayCell(row: AttendanceRegisterRow, date: string) {
  const day = row.days.find((item) => item.date === date)
  if (!day || !day.mark) return ''
  if (day.checkInLabel && (day.mark === 'P' || day.mark === 'L')) return `${day.mark}\n${day.checkInLabel}`
  return day.mark
}

function skipNote(report: AttendanceRegisterReport) {
  const offs = report.weeklyOffDays.map((day) => WEEKDAYS[day] || String(day))
  const holidays = report.skippedHolidays.map((item) => `${formatDate(item.date)} ${item.title}`)
  const parts: string[] = []
  if (offs.length) parts.push(`weekly offs: ${offs.join(', ')}`)
  if (holidays.length) parts.push(`holidays: ${holidays.join('; ')}`)
  return parts.length ? `Skipped ${parts.join('. ')}.` : 'No weekly offs or holidays fell in this range.'
}

function applyBorder(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: 'thin', color: { argb: LINE } },
    left: { style: 'thin', color: { argb: LINE } },
    bottom: { style: 'thin', color: { argb: LINE } },
    right: { style: 'thin', color: { argb: LINE } },
  }
}

export async function downloadAttendanceRegisterExcel(report: AttendanceRegisterReport) {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Pak Wattan'
  workbook.created = new Date()

  const sheet = workbook.addWorksheet('Attendance register', {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 6, activeCell: 'D7' }],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      horizontalCentered: true,
      printTitlesRow: '1:6',
    },
    headerFooter: {
      oddFooter: 'Pak Wattan staff attendance register  |  Page &P of &N',
    },
  })

  const includeYear = report.from.slice(0, 4) !== report.to.slice(0, 4)
  const headers = [
    'Sr. No',
    'Name',
    'Username',
    'Campus',
    'WhatsApp Number',
    'Registration Date',
    'First login date',
    ...report.workingDates.map((date) => formatDayHeader(date, includeYear)),
    'Present',
    'Late',
    'Absent',
    'Leave',
    'Attendance %',
  ]
  const lastColumn = headers.length

  sheet.mergeCells(1, 1, 1, lastColumn)
  sheet.mergeCells(2, 1, 2, lastColumn)
  sheet.mergeCells(3, 1, 3, lastColumn)
  sheet.mergeCells(4, 1, 4, lastColumn)

  const title = sheet.getCell(1, 1)
  title.value = 'Pak Wattan School & College of Sciences'
  title.font = { name: 'Calibri', size: 16, bold: true, color: { argb: BRAND } }
  title.alignment = { vertical: 'middle' }

  const subtitle = sheet.getCell(2, 1)
  subtitle.value = 'Staff attendance register'
  subtitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: TEXT } }

  const meta = sheet.getCell(3, 1)
  meta.value = `${report.campusName}   ·   ${formatDate(report.from)} to ${formatDate(report.to)}   ·   ${report.staffCount} staff   ·   ${report.workingDates.length} working ${report.workingDates.length === 1 ? 'day' : 'days'}`
  meta.font = { name: 'Calibri', size: 10, color: { argb: TEXT } }

  const note = sheet.getCell(4, 1)
  note.value = skipNote(report)
  note.font = { name: 'Calibri', size: 10, italic: true, color: { argb: MUTED } }

  sheet.getRow(1).height = 24
  sheet.getRow(2).height = 20
  sheet.getRow(3).height = 18
  sheet.getRow(4).height = 18
  sheet.getRow(5).height = 8

  const headerRow = sheet.getRow(6)
  headerRow.height = 32
  headers.forEach((header, index) => {
    const cell = headerRow.getCell(index + 1)
    cell.value = header
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: HEADER_TEXT } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND } }
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
    applyBorder(cell)
  })

  report.rows.forEach((row, rowIndex) => {
    const excelRow = sheet.getRow(7 + rowIndex)
    excelRow.height = 30
    const values: Array<string | number> = [
      row.serial,
      row.name,
      row.username || '—',
      row.campusName || '—',
      row.whatsAppNumber || '—',
      formatDate(row.registrationDate),
      formatFirstLogin(row),
      ...report.workingDates.map((date) => dayCell(row, date)),
      row.present,
      row.late,
      row.absent,
      row.leave,
      typeof row.attendancePercent === 'number' ? row.attendancePercent : '—',
    ]

    values.forEach((value, index) => {
      const cell = excelRow.getCell(index + 1)
      cell.value = value
      cell.font = { name: 'Calibri', size: 10, color: { argb: TEXT } }
      cell.alignment = {
        vertical: 'middle',
        horizontal: index === 1 || index === 2 || index === 3 ? 'left' : 'center',
        wrapText: true,
      }
      if (rowIndex % 2 === 1) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BRAND_SOFT } }
      }
      applyBorder(cell)

      const dayIndex = index - 7
      if (dayIndex >= 0 && dayIndex < report.workingDates.length) {
        const mark = String(value).split('\n')[0]
        if (MARK_FILL[mark]) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MARK_FILL[mark] } }
          cell.font = { name: 'Calibri', size: 9, bold: true, color: { argb: MARK_FONT[mark] } }
        }
      }

      if (index === 4) {
        cell.numFmt = '@'
        cell.value = row.whatsAppNumber || '—'
        cell.alignment = { vertical: 'middle', horizontal: 'center' }
      }

      if (index === values.length - 1 && typeof row.attendancePercent === 'number') {
        cell.numFmt = '0.0"%"'
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: TEXT } }
      }
    })
  })

  sheet.autoFilter = {
    from: { row: 6, column: 1 },
    to: { row: 6, column: lastColumn },
  }

  const widths = [8, 26, 34, 22, 17, 18, 17]
  widths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width
  })
  report.workingDates.forEach((_, index) => {
    sheet.getColumn(8 + index).width = 11
  })
  ;[11, 9, 10, 10, 13].forEach((width, index) => {
    sheet.getColumn(8 + report.workingDates.length + index).width = width
  })

  const legend = workbook.addWorksheet('How to read')
  legend.getColumn(1).width = 16
  legend.getColumn(2).width = 62
  legend.getCell('A1').value = 'How to read this register'
  legend.getCell('A1').font = { name: 'Calibri', size: 14, bold: true, color: { argb: BRAND } }
  legend.mergeCells('A1:B1')

  const legendRows: Array<[string, string]> = [
    ['P', 'Present. The check-in time is shown under the mark.'],
    ['L', 'Late. The check-in time is shown under the mark.'],
    ['A', 'Absent. A past working day with no attendance mark.'],
    ['Leave', 'Approved leave.'],
    ['Open', 'Today, and attendance is not marked yet.'],
    ['—', 'Not assigned on this date, or the date is before registration.'],
    ['Blank', 'Upcoming working day.'],
    ['Never', 'This staff member has not logged in.'],
    ['First login —', 'The first login date was not stored.'],
    ['WhatsApp', 'Saved as text so the leading zero stays visible.'],
  ]
  legendRows.forEach((item, index) => {
    const row = legend.getRow(index + 3)
    row.getCell(1).value = item[0]
    row.getCell(2).value = item[1]
    row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: TEXT } }
    row.getCell(2).font = { name: 'Calibri', size: 10, color: { argb: TEXT } }
    row.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' }
    row.height = 20
    if (MARK_FILL[item[0]]) {
      row.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MARK_FILL[item[0]] } }
      row.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: MARK_FONT[item[0]] } }
    }
  })

  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `staff-attendance-register-${report.from}_to_${report.to}.xlsx`
  link.click()
  URL.revokeObjectURL(url)
}
