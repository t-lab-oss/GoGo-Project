import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import type { Cluster, Trip } from 'shared';
import { TripsApi } from '../../../core/api/trips.api';
import { TripDetailComponent } from './trip-detail.component';

const cluster = (id: string, placeCount: number): Cluster => ({
  id,
  tripId: 't1',
  name: id,
  type: 'custom',
  startTime: '08:00',
  endTime: '10:00',
  order: 1,
  placeCount,
});

const hasData = new HttpErrorResponse({
  status: 409,
  error: { error: { code: 'CLUSTER_HAS_DATA', message: 'x', details: { placeCount: 2, checkinCount: 1 } } },
});

describe('sửa và xoá cụm ở trang chuyến', () => {
  function setup() {
    const api = jasmine.createSpyObj<TripsApi>('TripsApi', ['getTrip', 'listClusters', 'updateCluster', 'deleteCluster']);
    api.getTrip.and.returnValue(of({ id: 't1', startDate: '2026-01-01', endDate: '2026-01-02', totalSpent: 0, members: [], days: [] } as unknown as Trip));
    api.listClusters.and.returnValue(of([cluster('sang', 2), cluster('toi', 0)]));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: TripsApi, useValue: api },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ tripId: 't1' }) } } },
      ],
    });
    const fixture = TestBed.createComponent(TripDetailComponent);
    const component = fixture.componentInstance;
    const ids = () => component.clusters().map((c) => c.id);
    return { api, fixture, component, ids };
  }

  it('bấm bút cạnh tên cụm, sửa rồi lưu thì danh sách đổi ngay và giữ số quán', () => {
    const s = setup();
    const draft = { name: 'Điểm tâm', startTime: '07:00', endTime: '09:00' };
    s.api.updateCluster.and.returnValue(of({ ...cluster('sang', 0), ...draft }));
    s.fixture.detectChanges();
    const el = s.fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('button[aria-label="Sửa cụm sang"]')!.click();
    s.fixture.detectChanges();
    expect(el.querySelector('app-cluster-edit-sheet')).not.toBeNull();

    s.component.saveEdit(draft);
    expect(s.api.updateCluster).toHaveBeenCalledOnceWith('t1', 'sang', draft);
    expect(s.component.clusters()[0]).toEqual(jasmine.objectContaining({ ...draft, placeCount: 2 }));
    expect(s.component.editing()).toBeNull();
  });

  it('xoá cụm còn dữ liệu từ bảng sửa thì chuyển sang bảng xác nhận', () => {
    const s = setup();
    s.api.deleteCluster.and.returnValue(throwError(() => hasData));
    s.component.openEdit(s.component.clusters()[0]!);
    s.component.deleteCluster(s.component.editing()!);
    expect(s.component.editing()).toBeNull();
    expect(s.component.pendingDelete()?.id).toBe('sang');
  });

  it('cụm trống xoá ngay', () => {
    const s = setup();
    s.api.deleteCluster.and.returnValue(of(undefined));
    s.component.deleteCluster(cluster('toi', 0));
    expect(s.api.deleteCluster).toHaveBeenCalledOnceWith('t1', 'toi', false);
    expect(s.ids()).toEqual(['sang']);
  });

  it('cụm còn dữ liệu chỉ bị xoá sau khi xác nhận', () => {
    const s = setup();
    s.api.deleteCluster.and.returnValue(throwError(() => hasData));
    s.component.deleteCluster(cluster('sang', 2));
    expect(s.component.pendingDelete()).toEqual({ id: 'sang', name: 'sang', placeCount: 2, checkinCount: 1 });
    expect(s.ids()).toEqual(['sang', 'toi']);

    s.api.deleteCluster.and.returnValue(of(undefined));
    s.component.deleteCluster(s.component.pendingDelete()!, true);
    expect(s.api.deleteCluster).toHaveBeenCalledWith('t1', 'sang', true);
    expect(s.component.pendingDelete()).toBeNull();
    expect(s.ids()).toEqual(['toi']);
  });

  it('bấm Giữ lại thì không xoá gì', () => {
    const s = setup();
    s.api.deleteCluster.and.returnValue(throwError(() => hasData));
    s.component.deleteCluster(cluster('sang', 2));
    s.component.cancelDelete();
    expect(s.component.pendingDelete()).toBeNull();
    expect(s.api.deleteCluster).toHaveBeenCalledTimes(1);
    expect(s.ids()).toEqual(['sang', 'toi']);
  });
});
