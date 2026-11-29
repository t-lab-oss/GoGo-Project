import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import type { Cluster, Trip } from 'shared';
import { toApiError } from '../../../core/api/api-error';
import { TripsApi } from '../../../core/api/trips.api';
import { STATUS_LABEL, formatDM, formatVnd } from '../../../core/format';
import { AvatarComponent } from '../../../ui/avatar.component';
import { BackLinkComponent } from '../../../ui/back-link.component';
import { BottomSheetComponent } from '../../../ui/bottom-sheet.component';
import {
  DeleteClusterSheetComponent,
  pendingDeletion,
  type ClusterDeletion,
} from '../delete-cluster-sheet/delete-cluster-sheet.component';
import { ClusterEditSheetComponent, type ClusterDraft } from '../cluster-edit-sheet/cluster-edit-sheet.component';

/** Trang "Chuẩn bị chuyến": thông tin chuyến, thành viên và các cụm quán. */
@Component({
  selector: 'app-trip-detail',
  imports: [
    RouterLink,
    FormsModule,
    AvatarComponent,
    BackLinkComponent,
    BottomSheetComponent,
    DeleteClusterSheetComponent,
    ClusterEditSheetComponent,
  ],
  templateUrl: './trip-detail.component.html',
})
export class TripDetailComponent {
  private readonly api = inject(TripsApi);
  readonly tripId = inject(ActivatedRoute).snapshot.paramMap.get('tripId') ?? '';

  readonly trip = signal<Trip | null>(null);
  readonly clusters = signal<Cluster[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly showAdd = signal(false);
  readonly newCluster = { name: '', startTime: '08:00', endTime: '10:00' };
  readonly adding = signal(false);
  readonly addError = signal('');

  /** Cụm đang mở bảng sửa. */
  readonly editing = signal<Cluster | null>(null);
  readonly editSaving = signal(false);
  readonly editError = signal('');

  /** Cụm đang được xoá, để khoá nút trong lúc chờ. */
  readonly deletingId = signal('');
  readonly deleteError = signal('');
  /** Cụm còn dữ liệu đang chờ người dùng xác nhận. */
  readonly pendingDelete = signal<ClusterDeletion | null>(null);

  readonly statusLabel = STATUS_LABEL;
  readonly formatDM = formatDM;
  readonly formatVnd = formatVnd;
  readonly memberNames = computed(() =>
    (this.trip()?.members ?? []).map((m) => m.username).join(', '),
  );

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.getTrip(this.tripId).subscribe({
      next: (trip) => {
        this.trip.set(trip);
        this.api.listClusters(this.tripId).subscribe({
          next: (items) => {
            this.clusters.set(items);
            this.loading.set(false);
          },
          error: (err) => this.fail(err),
        });
      },
      error: (err) => this.fail(err),
    });
  }

  openAdd(): void {
    this.newCluster.name = '';
    this.newCluster.startTime = '08:00';
    this.newCluster.endTime = '10:00';
    this.addError.set('');
    this.showAdd.set(true);
  }

  addCluster(): void {
    this.adding.set(true);
    this.addError.set('');
    this.api.createCluster(this.tripId, this.newCluster).subscribe({
      next: (cluster) => {
        this.clusters.update((list) => [...list, cluster]);
        this.adding.set(false);
        this.showAdd.set(false);
      },
      error: (err) => {
        this.adding.set(false);
        this.addError.set(toApiError(err).message);
      },
    });
  }

  openEdit(cluster: Cluster): void {
    this.editError.set('');
    this.deleteError.set('');
    this.editing.set(cluster);
  }

  saveEdit(draft: ClusterDraft): void {
    const target = this.editing();
    if (!target || this.editSaving()) return;
    this.editSaving.set(true);
    this.editError.set('');
    this.deleteError.set('');
    this.api.updateCluster(this.tripId, target.id, draft).subscribe({
      next: ({ name, startTime, endTime }) => {
        this.clusters.update((list) =>
          list.map((c) => (c.id === target.id ? { ...c, name, startTime, endTime } : c)),
        );
        this.editSaving.set(false);
        this.editing.set(null);
      },
      error: (err) => {
        this.editSaving.set(false);
        this.editError.set(toApiError(err).message);
      },
    });
  }

  /** Cụm trống xoá ngay; cụm còn quán hoặc đã check-in thì server đòi xác nhận. */
  deleteCluster(cluster: { id: string; name: string }, confirmed = false): void {
    if (this.deletingId()) return;
    this.deletingId.set(cluster.id);
    this.editError.set('');
    this.deleteError.set('');
    this.api.deleteCluster(this.tripId, cluster.id, confirmed).subscribe({
      next: () => {
        this.clusters.update((list) => list.filter((c) => c.id !== cluster.id));
        this.pendingDelete.set(null);
        this.editing.set(null);
        this.deletingId.set('');
      },
      error: (err) => {
        this.deletingId.set('');
        const apiError = toApiError(err);
        const pending = pendingDeletion(apiError, cluster);
        if (!pending) {
          this.deleteError.set(apiError.message);
          return;
        }
        this.editing.set(null);
        this.pendingDelete.set(pending);
      },
    });
  }

  cancelDelete(): void {
    if (this.deletingId()) return;
    this.pendingDelete.set(null);
    this.deleteError.set('');
  }

  private fail(err: unknown): void {
    this.error.set(toApiError(err).message);
    this.loading.set(false);
  }
}
