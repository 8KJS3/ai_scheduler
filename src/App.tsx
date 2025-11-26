import { useState, useEffect } from 'react';
import { MonthlyCalendar } from './components/MonthlyCalendar';
import { ScheduleDialog } from './components/ScheduleDialog';
import { RecommendationDialog } from './components/RecommendationDialog';
import { OnboardingDialog } from './components/OnboardingDialog';
import { Button } from './components/ui/button';
import { Calendar, Brain, Settings } from 'lucide-react';
import type { Schedule, ScheduleType, PreferenceData } from './types';

function App() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [preferences, setPreferences] = useState<PreferenceData>({});
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [recommendationDialogOpen, setRecommendationDialogOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Check if onboarding is completed
  useEffect(() => {
    const onboardingCompleted = localStorage.getItem('onboardingCompleted');
    if (!onboardingCompleted) {
      setShowOnboarding(true);
    }
  }, []);

  // Load schedules and preferences from localStorage
  useEffect(() => {
    const savedSchedules = localStorage.getItem('schedules');
    const savedPreferences = localStorage.getItem('preferences');
    
    if (savedSchedules) {
      setSchedules(JSON.parse(savedSchedules));
    }
    
    if (savedPreferences) {
      setPreferences(JSON.parse(savedPreferences));
    } else {
      // Initialize preferences with empty vectors for each type
      const types: ScheduleType[] = ['업무', '식사', '사적 약속', '운동', '여가생활', '게임', '공부'];
      const initialPreferences: PreferenceData = {};
      types.forEach(type => {
        // 7 days * 48 half-hour slots
        initialPreferences[type] = Array(7).fill(null).map(() => Array(48).fill(0));
      });
      setPreferences(initialPreferences);
    }
  }, []);

  // Save schedules to localStorage
  useEffect(() => {
    if (schedules.length > 0 || localStorage.getItem('schedules')) {
      localStorage.setItem('schedules', JSON.stringify(schedules));
    }
  }, [schedules]);

  // Save preferences to localStorage
  useEffect(() => {
    if (Object.keys(preferences).length > 0) {
      localStorage.setItem('preferences', JSON.stringify(preferences));
    }
  }, [preferences]);

  const updatePreference = (type: ScheduleType, dayOfWeek: number, timeSlot: number) => {
    setPreferences(prev => {
      const updated = { ...prev };
      if (!updated[type]) {
        updated[type] = Array(7).fill(null).map(() => Array(48).fill(0));
      }
      // Increase preference value
      updated[type][dayOfWeek][timeSlot] += 1;
      return updated;
    });
  };

  const addSchedule = (schedule: Omit<Schedule, 'id'>) => {
    const newSchedule = {
      ...schedule,
      id: crypto.randomUUID(),
    };
    setSchedules(prev => [...prev, newSchedule]);
    
    // Update preference (only for flexible schedules or single occurrences)
    if (schedule.mode !== 'fixed' || !schedule.isRecurring) {
      const date = new Date(schedule.dateTime);
      const dayOfWeek = date.getDay();
      const timeSlot = date.getHours() * 2 + (date.getMinutes() >= 30 ? 1 : 0);
      updatePreference(schedule.type, dayOfWeek, timeSlot);
    }
  };

  const updateSchedule = (schedule: Schedule) => {
    setSchedules(prev => prev.map(s => s.id === schedule.id ? schedule : s));
    
    // Update preference
    const date = new Date(schedule.dateTime);
    const dayOfWeek = date.getDay();
    const timeSlot = date.getHours() * 2 + (date.getMinutes() >= 30 ? 1 : 0);
    updatePreference(schedule.type, dayOfWeek, timeSlot);
  };

  const deleteSchedule = (id: string) => {
    setSchedules(prev => prev.filter(s => s.id !== id));
  };

  const handleEditSchedule = (schedule: Schedule) => {
    setEditingSchedule(schedule);
    setScheduleDialogOpen(true);
  };

  const handleCloseScheduleDialog = () => {
    setScheduleDialogOpen(false);
    setEditingSchedule(null);
  };

  const handleOnboardingComplete = (data: {
    activeHoursStart: string;
    activeHoursEnd: string;
    maxFocusTime: string;
    sleepTimeStart: string;
    sleepTimeEnd: string;
  }) => {
    // Save onboarding data
    localStorage.setItem('onboardingCompleted', 'true');
    localStorage.setItem('onboardingData', JSON.stringify(data));
    
    // Initialize preferences based on onboarding data
    const types: ScheduleType[] = ['업무', '식사', '사적 약속', '운동', '여가생활', '게임', '공부'];
    const initialPreferences: PreferenceData = {};
    
    // Parse time strings
    const [activeStartHour, activeStartMinute] = data.activeHoursStart.split(':').map(Number);
    const [activeEndHour, activeEndMinute] = data.activeHoursEnd.split(':').map(Number);
    const [sleepStartHour, sleepStartMinute] = data.sleepTimeStart.split(':').map(Number);
    const [sleepEndHour, sleepEndMinute] = data.sleepTimeEnd.split(':').map(Number);
    
    const activeStartSlot = activeStartHour * 2 + (activeStartMinute >= 30 ? 1 : 0);
    const activeEndSlot = activeEndHour * 2 + (activeEndMinute >= 30 ? 1 : 0);
    const sleepStartSlot = sleepStartHour * 2 + (sleepStartMinute >= 30 ? 1 : 0);
    const sleepEndSlot = sleepEndHour * 2 + (sleepEndMinute >= 30 ? 1 : 0);
    
    types.forEach(type => {
      // Initialize 7 days * 48 half-hour slots
      const typePreferences = Array(7).fill(null).map(() => Array(48).fill(0));
      
      // Apply preferences for each day
      for (let day = 0; day < 7; day++) {
        for (let slot = 0; slot < 48; slot++) {
          // Boost active hours
          if (activeStartSlot <= activeEndSlot) {
            if (slot >= activeStartSlot && slot < activeEndSlot) {
              typePreferences[day][slot] = 2;
            }
          } else {
            // Handle overnight active hours (rare case)
            if (slot >= activeStartSlot || slot < activeEndSlot) {
              typePreferences[day][slot] = 2;
            }
          }
          
          // Reduce sleep hours (set to negative to discourage)
          if (sleepStartSlot <= sleepEndSlot) {
            if (slot >= sleepStartSlot && slot < sleepEndSlot) {
              typePreferences[day][slot] = -3;
            }
          } else {
            // Handle overnight sleep (common case)
            if (slot >= sleepStartSlot || slot < sleepEndSlot) {
              typePreferences[day][slot] = -3;
            }
          }
        }
      }
      
      initialPreferences[type] = typePreferences;
    });
    
    setPreferences(initialPreferences);
    setShowOnboarding(false);
  };

  const handleSettingsComplete = (data: {
    activeHoursStart: string;
    activeHoursEnd: string;
    maxFocusTime: string;
    sleepTimeStart: string;
    sleepTimeEnd: string;
  }) => {
    // Update settings - reuse the same logic as onboarding
    handleOnboardingComplete(data);
    setShowSettings(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="flex items-center gap-2 mb-2">
            <Calendar className="w-8 h-8 text-indigo-600" />
            AI-Scheduler
          </h1>
          <p className="text-muted-foreground">
            AI가 당신의 패턴을 학습하여 최적의 일정을 추천합니다
          </p>
        </div>

        <div className="flex gap-3 mb-6">
          <Button onClick={() => setScheduleDialogOpen(true)} size="lg">
            <Calendar className="w-4 h-4 mr-2" />
            일정 추가
          </Button>
          <Button 
            onClick={() => setRecommendationDialogOpen(true)} 
            variant="outline" 
            size="lg"
          >
            <Brain className="w-4 h-4 mr-2" />
            AI 일정 추천
          </Button>
          <Button 
            onClick={() => setShowSettings(true)} 
            variant="outline" 
            size="lg"
          >
            <Settings className="w-4 h-4 mr-2" />
            개인 설정
          </Button>
        </div>

        <MonthlyCalendar 
          schedules={schedules} 
          onEditSchedule={handleEditSchedule}
          onDeleteSchedule={deleteSchedule}
        />

        <ScheduleDialog
          open={scheduleDialogOpen}
          onClose={handleCloseScheduleDialog}
          onSave={editingSchedule ? updateSchedule : addSchedule}
          editingSchedule={editingSchedule}
        />

        <RecommendationDialog
          open={recommendationDialogOpen}
          onClose={() => setRecommendationDialogOpen(false)}
          preferences={preferences}
          schedules={schedules}
          onAcceptRecommendation={(schedule) => {
            addSchedule(schedule);
            setRecommendationDialogOpen(false);
          }}
          updatePreference={updatePreference}
        />

        <OnboardingDialog
          open={showOnboarding}
          onComplete={handleOnboardingComplete}
        />

        <OnboardingDialog
          open={showSettings}
          onComplete={handleSettingsComplete}
          isSettings={true}
          onClose={() => setShowSettings(false)}
        />
      </div>
    </div>
  );
}

export default App;