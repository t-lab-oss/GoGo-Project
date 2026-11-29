import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import type { ApiError } from '../../../core/api/api-error';
import { BottomSheetComponent } from '../../../ui/bottom-sheet.component';

/** Cụm đang chờ xác nhận xoá, kèm những gì nó đang giữ. */
export interface ClusterDeletion {
  id: string;
  name: string;
  placeCount: number;
  checkinCount: number;
}

/** Đọc lỗi CLUSTER_HAS_DATA thành nội dung cần xác nhận. Lỗi khác trả null. */
export function pendingDeletion(error: ApiError, cluster: { id: string; name: string }): ClusterDeletion | null {
  if (error.code !== 'CLUSTER_HAS_DATA') return null;
  const { placeCount, checkinCount } = error.details as { placeCount: number; checkinCount: number };
  return { id: cluster.id, name: cluster.name, placeCount, checkinCount };
}

/** Bảng xác nhận xoá cụm còn quán hoặc đã có check-in. */
@Component({
  selector: 'app-delete-cluster-sheet',
  imports: [BottomSheetComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-bottom-sheet (closed)="closed.emit()">
      <h2 class="m-0 text-[22px] font-bold tracking-[-0.3px]">Xoá cụm “{{ target().name }}”?</h2>
      @if (target().placeCount > 0) {
        <p class="m-0 text-sm"><b>{{ target().placeCount }} quán</b> trong cụm sẽ bị xoá với mọi thành viên.</p>
      }
      @if (target().checkinCount > 0) {
        <p class="m-0 text-sm text-muted">
          <b>{{ target().checkinCount }} lượt check-in</b> đã ghi và chi tiêu đi kèm vẫn được giữ trong recap.
        </p>
      }
      <p class="m-0 text-sm text-muted">Không khôi phục lại cụm được.</p>
      @if (error()) {
        <p class="m-0 text-sm text-danger" role="alert">{{ error() }}</p>
      }
      <button type="button" class="btn bg-danger text-white" [disabled]="busy()" (click)="confirmed.emit()">
        {{ busy() ? 'Đang xoá…' : 'Xác nhận xoá cụm' }}
      </button>
      <button type="button" class="btn btn-outline" [disabled]="busy()" (click)="closed.emit()">Giữ lại</button>
    </app-bottom-sheet>
  `,
})
export class DeleteClusterSheetComponent {
  readonly target = input.required<ClusterDeletion>();
  readonly busy = input(false);
  readonly error = input('');
  readonly confirmed = output<void>();
  readonly closed = output<void>();
}
