import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environment/environment';
import { AdvisorMeeting, ThesisProgressSummary } from '../models/thesis.interface';

export interface AdvisorMeetingCreate {
  thesis_id: string;
  advisor_id: string;
  meeting_date: string;
  notes: string;
  attachments?: string[];
  progress_percentage: number;
  metadata?: any;
}

export interface AdvisorMeetingUpdate {
  meeting_date?: string;
  notes?: string;
  attachments?: string[];
  progress_percentage?: number;
  metadata?: any;
}

export interface AdvisorMeetingListResponse {
  meetings: AdvisorMeeting[];
  total: number;
  page: number;
  page_size: number;
}

@Injectable({
  providedIn: 'root'
})
export class AdvisorMeetingService {
  private apiUrl = `${environment.apiUrl}/api/v1/advisor-meetings`;

  constructor(private http: HttpClient) {}

  createMeeting(data: AdvisorMeetingCreate): Observable<AdvisorMeeting> {
    return this.http.post<AdvisorMeeting>(this.apiUrl, data);
  }

  getThesisMeetings(thesisId: string, page: number = 1, pageSize: number = 50): Observable<AdvisorMeetingListResponse> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('page_size', pageSize.toString());
    return this.http.get<AdvisorMeetingListResponse>(`${this.apiUrl}/thesis/${thesisId}`, { params });
  }

  getAdvisorMeetings(advisorId: string, page: number = 1, pageSize: number = 50): Observable<AdvisorMeetingListResponse> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('page_size', pageSize.toString());
    return this.http.get<AdvisorMeetingListResponse>(`${this.apiUrl}/advisor/${advisorId}`, { params });
  }

  getThesisProgress(thesisId: string): Observable<ThesisProgressSummary> {
    return this.http.get<ThesisProgressSummary>(`${this.apiUrl}/progress/${thesisId}`);
  }

  updateMeeting(meetingId: string, data: AdvisorMeetingUpdate): Observable<AdvisorMeeting> {
    return this.http.patch<AdvisorMeeting>(`${this.apiUrl}/${meetingId}`, data);
  }
}
