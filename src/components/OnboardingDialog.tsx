import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Sparkles } from 'lucide-react';

interface OnboardingData {
  activeHoursStart: string;
  activeHoursEnd: string;
  maxFocusTime: string;
  sleepTimeStart: string;
  sleepTimeEnd: string;
}

interface OnboardingDialogProps {
  open: boolean;
  onComplete: (data: OnboardingData) => void;
  isSettings?: boolean;
  onClose?: () => void;
}

export function OnboardingDialog({ open, onComplete, isSettings = false, onClose }: OnboardingDialogProps) {
  const [formData, setFormData] = useState<OnboardingData>({
    activeHoursStart: '09:00',
    activeHoursEnd: '18:00',
    maxFocusTime: '120',
    sleepTimeStart: '23:00',
    sleepTimeEnd: '07:00',
  });

  // Load existing settings when in settings mode
  useEffect(() => {
    if (isSettings && open) {
      const savedData = localStorage.getItem('onboardingData');
      if (savedData) {
        setFormData(JSON.parse(savedData));
      }
    }
  }, [isSettings, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete(formData);
    if (isSettings) {
      localStorage.setItem('onboardingData', JSON.stringify(formData));
    }
    if (onClose) {
      onClose();
    }
  };

  const handleChange = (field: keyof OnboardingData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={isSettings && onClose ? onClose : undefined}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="size-6 text-blue-600" />
            <DialogTitle>
              {isSettings ? '개인 설정' : 'AI-Scheduler에 오신 것을 환영합니다!'}
            </DialogTitle>
          </div>
          <DialogDescription>
            {isSettings 
              ? '일정 추천을 위한 기본 설정을 변경할 수 있습니다.'
              : 'AI-Scheduler는 당신의 생활 패턴을 학습하여 최적의 일정을 추천해드립니다.'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* 환영 메시지 */}
          {!isSettings && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-blue-900">
                먼저 몇 가지 질문에 답변해주시면, 더 정확한 추천을 제공할 수 있습니다.
              </p>
            </div>
          )}

          {/* 입력 폼 */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 주요 활동 시간대 */}
            <div className="space-y-3">
              <Label className="text-base">
                1. 주요 활동 시간대는 언제인가요?
              </Label>
              <p className="text-sm text-muted-foreground">
                일반적으로 활동하는 시간대를 알려주세요.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="activeHoursStart">시작 시간</Label>
                  <Input
                    id="activeHoursStart"
                    type="time"
                    step="1800"
                    value={formData.activeHoursStart}
                    onChange={(e) => handleChange('activeHoursStart', e.target.value)}
                    className="text-foreground [color-scheme:light]"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="activeHoursEnd">종료 시간</Label>
                  <Input
                    id="activeHoursEnd"
                    type="time"
                    step="1800"
                    value={formData.activeHoursEnd}
                    onChange={(e) => handleChange('activeHoursEnd', e.target.value)}
                    className="text-foreground [color-scheme:light]"
                    required
                  />
                </div>
              </div>
            </div>

            {/* 최대 집중 시간 */}
            <div className="space-y-3">
              <Label htmlFor="maxFocusTime" className="text-base">
                2. 한 번에 집중할 수 있는 최대 시간은 얼마나 되나요?
              </Label>
              <p className="text-sm text-muted-foreground">
                업무나 공부에 연속으로 집중할 수 있는 시간을 알려주세요. (분 단위)
              </p>
              <div className="flex items-center gap-2">
                <Input
                  id="maxFocusTime"
                  type="number"
                  min="30"
                  max="480"
                  step="30"
                  value={formData.maxFocusTime}
                  onChange={(e) => handleChange('maxFocusTime', e.target.value)}
                  className="max-w-xs"
                  required
                />
                <span className="text-sm text-muted-foreground">분</span>
              </div>
            </div>

            {/* 취침 시간대 */}
            <div className="space-y-3">
              <Label className="text-base">
                3. 평소 취침 시간대는 언제인가요?
              </Label>
              <p className="text-sm text-muted-foreground">
                보통 잠자리에 드는 시간과 일어나는 시간을 알려주세요.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sleepTimeStart">취침 시간</Label>
                  <Input
                    id="sleepTimeStart"
                    type="time"
                    step="1800"
                    value={formData.sleepTimeStart}
                    onChange={(e) => handleChange('sleepTimeStart', e.target.value)}
                    className="text-foreground [color-scheme:light]"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sleepTimeEnd">기상 시간</Label>
                  <Input
                    id="sleepTimeEnd"
                    type="time"
                    step="1800"
                    value={formData.sleepTimeEnd}
                    onChange={(e) => handleChange('sleepTimeEnd', e.target.value)}
                    className="text-foreground [color-scheme:light]"
                    required
                  />
                </div>
              </div>
            </div>

            {/* 제출 버튼 */}
            <div className="flex justify-end pt-4">
              <Button type="submit" size="lg" className="gap-2">
                <Sparkles className="size-4" />
                {isSettings ? '저장' : '시작하기'}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}