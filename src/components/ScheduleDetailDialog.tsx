import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Calendar, Clock, Tag, Edit2, Trash2 } from 'lucide-react';
import type { Schedule } from '../types';

interface ScheduleDetailDialogProps {
  schedule: Schedule | null;
  open: boolean;
  onClose: () => void;
  onEdit: (schedule: Schedule) => void;
  onDelete: (id: string) => void;
}

const DAYS_KR = ['일', '월', '화', '수', '목', '금', '토'];

export function ScheduleDetailDialog({
  schedule,
  open,
  onClose,
  onEdit,
  onDelete,
}: ScheduleDetailDialogProps) {
  if (!schedule) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 (${DAYS_KR[date.getDay()]})`;
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0 && mins > 0) {
      return `${hours}시간 ${mins}분`;
    } else if (hours > 0) {
      return `${hours}시간`;
    } else {
      return `${mins}분`;
    }
  };

  const getEndTime = () => {
    const start = new Date(schedule.dateTime);
    const end = new Date(start.getTime() + schedule.duration * 60000);
    return formatTime(end.toISOString());
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{schedule.title}</DialogTitle>
          <DialogDescription>
            일정 상세 정보
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="flex items-start gap-3">
            <Tag className="w-5 h-5 mt-0.5 text-muted-foreground" />
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-1">일정 형태</div>
              <Badge variant="outline">{schedule.type}</Badge>
              {schedule.mode === 'fixed' && (
                <Badge variant="outline" className="ml-2 bg-blue-50 text-blue-700">
                  고정 일정
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Calendar className="w-5 h-5 mt-0.5 text-muted-foreground" />
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-1">날짜</div>
              <div>{formatDate(schedule.dateTime)}</div>
              {schedule.mode === 'fixed' && schedule.startDate && schedule.endDate && (
                <div className="mt-2 text-sm">
                  <div className="text-muted-foreground">반복 기간</div>
                  <div>
                    {formatDate(schedule.startDate)} ~ {formatDate(schedule.endDate)}
                  </div>
                  {schedule.recurringDays && schedule.recurringDays.length > 0 && (
                    <div className="mt-1">
                      <span className="text-muted-foreground">반복 요일: </span>
                      {schedule.recurringDays.map(d => DAYS_KR[d]).join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 mt-0.5 text-muted-foreground" />
            <div className="flex-1">
              <div className="text-sm text-muted-foreground mb-1">시간</div>
              <div>
                {formatTime(schedule.dateTime)} ~ {getEndTime()}
              </div>
              <div className="text-sm text-muted-foreground mt-1">
                소요 시간: {formatDuration(schedule.duration)}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              if (window.confirm('이 일정을 삭제하시겠습니까?')) {
                onDelete(schedule.id);
              }
            }}
            className="mr-auto"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            삭제
          </Button>
          <Button variant="outline" onClick={onClose}>
            닫기
          </Button>
          <Button onClick={() => onEdit(schedule)}>
            <Edit2 className="w-4 h-4 mr-2" />
            수정
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
