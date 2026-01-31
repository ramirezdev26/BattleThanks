import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Room, CreateRoomRequest } from '../models/room.model';

@Injectable({
  providedIn: 'root'
})
export class RoomService {
  private readonly API_URL = 'http://localhost:5194/api/rooms';

  constructor(private http: HttpClient) {}

  /**
   * Obtener todas las salas disponibles
   */
  getRooms(): Observable<Room[]> {
    return this.http.get<Room[]>(this.API_URL).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Obtener una sala específica por ID
   */
  getRoom(id: number): Observable<Room> {
    return this.http.get<Room>(`${this.API_URL}/${id}`).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Crear nueva sala (requiere autenticación)
   */
  createRoom(request: CreateRoomRequest): Observable<Room> {
    return this.http.post<Room>(this.API_URL, request).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Unirse a una sala existente (requiere autenticación)
   */
  joinRoom(roomId: number): Observable<Room> {
    return this.http.put<Room>(`${this.API_URL}/${roomId}/join`, {}).pipe(
      catchError(this.handleError)
    );
  }

  /**
   * Manejo de errores HTTP
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'An error occurred';

    if (error.error instanceof ErrorEvent) {
      // Error del cliente
      errorMessage = `Error: ${error.error.message}`;
    } else {
      // Error del servidor
      if (error.status === 401) {
        errorMessage = 'Authentication required';
      } else if (error.status === 404) {
        errorMessage = 'Room not found';
      } else if (error.status === 409) {
        errorMessage = 'Room is full or already joined';
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Server error: ${error.status}`;
      }
    }

    return throwError(() => new Error(errorMessage));
  }
}
