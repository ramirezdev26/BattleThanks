import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { map, tap, catchError } from 'rxjs/operators';
import { LoginRequest, RegisterRequest, AuthResponse, User } from '../models/auth.model';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly API_URL = 'http://localhost:5194/api/auth';
  private readonly TOKEN_KEY = 'battletanks_token';
  private readonly USER_KEY = 'battletanks_user';

  // Signals para estado reactivo
  isAuthenticated = signal<boolean>(this.hasToken());
  currentUser = signal<User | null>(this.getUserFromStorage());

  constructor(private http: HttpClient) {
    // Verificar token al inicializar
    this.checkAuthStatus();
  }

  /**
   * Registrar nuevo usuario
   */
  register(request: RegisterRequest): Observable<void> {
    return this.http.post<any>(`${this.API_URL}/register`, request).pipe(
      map(() => undefined),
      catchError(this.handleError)
    );
  }

  /**
   * Iniciar sesión
   */
  login(request: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/login`, request).pipe(
      tap(response => this.setSession(response)),
      catchError(this.handleError)
    );
  }

  /**
   * Cerrar sesión
   */
  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.isAuthenticated.set(false);
    this.currentUser.set(null);
  }

  /**
   * Obtener token JWT
   */
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /**
   * Verificar si hay token
   */
  private hasToken(): boolean {
    const token = this.getToken();
    if (!token) return false;

    // Verificar si el token ha expirado
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const expiry = payload.exp * 1000; // Convertir a milisegundos
      return Date.now() < expiry;
    } catch {
      return false;
    }
  }

  /**
   * Guardar sesión
   */
  private setSession(authResponse: AuthResponse): void {
    localStorage.setItem(this.TOKEN_KEY, authResponse.token);

    const user: User = {
      id: authResponse.userId,
      username: authResponse.username,
      email: authResponse.email
    };

    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
    this.isAuthenticated.set(true);
    this.currentUser.set(user);
  }

  /**
   * Obtener usuario de localStorage
   */
  private getUserFromStorage(): User | null {
    const userJson = localStorage.getItem(this.USER_KEY);
    if (!userJson) return null;

    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }

  /**
   * Verificar estado de autenticación
   */
  private checkAuthStatus(): void {
    if (this.hasToken()) {
      this.isAuthenticated.set(true);
      this.currentUser.set(this.getUserFromStorage());
    } else {
      this.logout();
    }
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
        errorMessage = 'Invalid username or password';
      } else if (error.status === 409) {
        errorMessage = 'Username or email already exists';
      } else if (error.error?.message) {
        errorMessage = error.error.message;
      } else {
        errorMessage = `Server error: ${error.status}`;
      }
    }

    return throwError(() => new Error(errorMessage));
  }
}
