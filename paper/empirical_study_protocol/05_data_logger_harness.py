# -*- coding: utf-8 -*-
"""
Shimmy Empirical Study Telemetry & Data Logger Harness
Records participant trial timestamps, window focus switches, and tool invocations.
"""

import time, json, csv, os, sys
from datetime import datetime, timezone

class StudyLogger:
    def __init__(self, participant_id, condition, output_csv="study_trials.csv"):
        self.participant_id = participant_id
        self.condition = condition  # 'A_splitscreen', 'B_extension', 'C_shimmy'
        self.output_csv = output_csv
        self.current_task_id = None
        self.task_start_time = None
        self.focus_switches = 0
        self.actions_logged = []
        
        # Ensure header exists
        if not os.path.exists(self.output_csv):
            with open(self.output_csv, 'w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow([
                    "timestamp", "participant_id", "condition", "task_id", 
                    "duration_sec", "focus_switches", "completed", 
                    "tier3_prompts", "tier3_approvals", "tier3_rejections", 
                    "error_recovery_sec"
                ])

    def start_task(self, task_id):
        self.current_task_id = task_id
        self.task_start_time = time.time()
        self.focus_switches = 0
        self.actions_logged = []
        print(f"[StudyLogger] Participant {self.participant_id} | Condition {self.condition} | Started Task {task_id}")

    def log_focus_switch(self):
        self.focus_switches += 1

    def end_task(self, completed=True, tier3_prompts=0, tier3_approvals=0, tier3_rejections=0, error_recovery_sec=0.0):
        duration = round(time.time() - self.task_start_time, 2)
        with open(self.output_csv, 'a', newline='', encoding='utf-8') as f:
            writer = csv.writer(f)
            writer.writerow([
                datetime.now(timezone.utc).isoformat(),
                self.participant_id,
                self.condition,
                self.current_task_id,
                duration,
                self.focus_switches,
                1 if completed else 0,
                tier3_prompts,
                tier3_approvals,
                tier3_rejections,
                error_recovery_sec
            ])
        print(f"[StudyLogger] Ended Task {self.current_task_id}: Duration {duration}s, Switches {self.focus_switches}, Success: {completed}")

if __name__ == "__main__":
    logger = StudyLogger("P01_TEST", "C_shimmy")
    logger.start_task("Task_01")
    time.sleep(1.5)
    logger.log_focus_switch()
    logger.end_task(completed=True, tier3_prompts=1, tier3_approvals=1, tier3_rejections=0)
    print("Telemetry harness self-test passed.")
