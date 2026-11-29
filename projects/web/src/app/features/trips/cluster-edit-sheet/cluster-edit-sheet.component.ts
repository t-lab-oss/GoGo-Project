import { ChangeDetectionStrategy, Component, type OnInit, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BottomSheetComponent } from '../../../ui/bottom-sheet.component';

export interface ClusterDraft {
  name: string;
  startTime: string;
  endTime: string;
}

/** Bảng sửa tên, giờ và xoá cụm. Nơi dùng lo việc gọi API. */
@Component({
  selector: 'app-cluster-edit-sheet',
  imports: [FormsModule, BottomSheetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-bottom-sheet (closed)="closed.emit()">
      <h2 class="m-0 text-[22px] font-bold tracking-[-0.3px]">Sửa cụm</h2>
      <form class="flex flex-col gap-3" (ngSubmit)="saved.emit({ name: draft.name, startTime: draft.startTime, endTime: draft.endTime })">
        <div>
          <label class="field-label" for="cn">Tên cụm</label>
          <input id="cn" name="cn" class="field-input" type="text" maxlength="40" required [(ngModel)]="draft.name" />
        </div>
        <div class="flex gap-3">
          <div class="min-w-0 flex-1">
            <label class="field-label" for="g1">Từ</label>
            <input id="g1" name="g1" class="field-input" type="time" required [(ngModel)]="draft.startTime" />
          </div>
          <div class="min-w-0 flex-1">
            <label class="field-label" for="g2">Đến</label>
            <input id="g2" name="g2" class="field-input" type="time" required [(ngModel)]="draft.endTime" />
          </div>
        </div>
        @if (error()) {
          <p class="m-0 text-sm text-danger" role="alert">{{ error() }}</p>
        }
        <button type="submit" class="btn btn-primary" [disabled]="saving() || deleting() || !draft.name.trim()">
          {{ saving() ? 'Đang lưu…' : 'Lưu' }}
        </button>
        @if (canDelete()) {
          <button type="button" class="btn h-11 bg-transparent text-danger" [disabled]="saving() || deleting()" (click)="removeRequested.emit()">
            {{ deleting() ? 'Đang xoá…' : 'Xoá cụm' }}
          </button>
        }
        <button type="button" class="btn h-11 bg-transparent text-muted" (click)="closed.emit()">Huỷ</button>
      </form>
    </app-bottom-sheet>
  `,
})
export class ClusterEditSheetComponent implements OnInit {
  readonly cluster = input.required<ClusterDraft>();
  /** Cụm cuối cùng của chuyến thì không xoá được. */
  readonly canDelete = input(true);
  readonly saving = input(false);
  readonly deleting = input(false);
  readonly error = input('');
  readonly saved = output<ClusterDraft>();
  readonly removeRequested = output<void>();
  readonly closed = output<void>();

  protected draft: ClusterDraft = { name: '', startTime: '', endTime: '' };

  /** Chép một lần lúc mở, để dữ liệu tải lại không ghi đè thứ đang gõ. */
  ngOnInit(): void {
    const { name, startTime, endTime } = this.cluster();
    this.draft = { name, startTime, endTime };
  }
}
