import { Injectable, ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  // ==========================================
  // SECTION 3.1 - INSCRIPTION
  // ==========================================

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (existingUser) {
      throw new ConflictException('Ce numéro de téléphone est déjà utilisé');
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        password: hashedPassword,
      },
    });

    // Créer un wallet pour l'utilisateur
    await this.prisma.wallet.create({
      data: {
        userId: user.id,
        balance: 0,
      },
    });

    // Générer les tokens
    const tokens = await this.generateTokens(user.id, user.phone);

    return {
      message: 'Inscription réussie',
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
      },
      ...tokens,
    };
  }

  // ==========================================
  // SECTION 3.1 - CONNEXION
  // ==========================================

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { phone: dto.phone },
    });

    if (!user) {
      throw new UnauthorizedException('Numéro de téléphone ou mot de passe incorrect');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Numéro de téléphone ou mot de passe incorrect');
    }

    // Mettre à jour la date de dernière connexion
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const tokens = await this.generateTokens(user.id, user.phone);

    return {
      message: 'Connexion réussie',
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
      },
      ...tokens,
    };
  }

  // ==========================================
  // SECTION 3.1 - REFRESH TOKEN
  // ==========================================

  async refreshToken(dto: RefreshTokenDto) {
    const user = await this.prisma.user.findFirst({
      where: { refreshToken: dto.refreshToken },
    });

    if (!user) {
      throw new UnauthorizedException('Refresh token invalide');
    }

    const tokens = await this.generateTokens(user.id, user.phone);

    return tokens;
  }

  // ==========================================
  // SECTION 3.1 - DÉCONNEXION
  // ==========================================

  async logout(userId: string) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken: null },
    });

    return { message: 'Déconnexion réussie' };
  }

  // ==========================================
  // SECTION 3.1 - GÉNÉRATION DES TOKENS
  // ==========================================

  private async generateTokens(userId: string, phone: string) {
    // Payload simplifié
    const payload = { sub: userId, phone };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: '30d' as any,
    });

    // Stocker le refresh token en base de données
    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshToken },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    };
  }

  // ==========================================
  // SECTION 3.1 - RÉINITIALISATION DU MOT DE PASSE
  // ==========================================

  async forgotPassword(phone: string) {
    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new BadRequestException('Aucun compte associé à ce numéro');
    }

    // Générer un code OTP à 6 chiffres
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        otpCode: resetCode,
        otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
      },
    });

    // TODO: Intégration SMS (Twilio, Orange Money, etc.)
    console.log(`📱 Code OTP pour ${phone}: ${resetCode}`);

    return {
      message: 'Un code de réinitialisation a été envoyé par SMS',
    };
  }

  async resetPassword(phone: string, code: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new BadRequestException('Utilisateur non trouvé');
    }

    if (user.otpCode !== code) {
      throw new BadRequestException('Code invalide');
    }

    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      throw new BadRequestException('Le code a expiré');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        otpCode: null,
        otpExpiresAt: null,
      },
    });

    return { message: 'Mot de passe réinitialisé avec succès' };
  }

  // ==========================================
  // SECTION 3.1 - ENVOI OTP
  // ==========================================

  async sendOtp(phone: string) {
    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new BadRequestException('Aucun compte associé à ce numéro');
    }

    // Générer un code OTP à 6 chiffres
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    // Stocker le code avec expiration (5 minutes)
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        otpCode,
        otpExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    // TODO: Intégration SMS (Twilio, Orange Money, etc.)
    console.log(`📱 Code OTP pour ${phone}: ${otpCode}`);

    return {
      message: 'Un code OTP a été envoyé par SMS',
      expiresIn: '5 minutes',
    };
  }

  // ==========================================
  // SECTION 3.1 - VÉRIFICATION OTP
  // ==========================================

  async verifyOtp(phone: string, code: string) {
    const user = await this.prisma.user.findUnique({
      where: { phone },
    });

    if (!user) {
      throw new BadRequestException('Utilisateur non trouvé');
    }

    if (user.otpCode !== code) {
      throw new BadRequestException('Code OTP invalide');
    }

    if (!user.otpExpiresAt || user.otpExpiresAt < new Date()) {
      throw new BadRequestException('Le code OTP a expiré');
    }

    // Marquer l'utilisateur comme vérifié
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        isVerified: true,
        otpCode: null,
        otpExpiresAt: null,
      },
    });

    return {
      message: 'Compte vérifié avec succès',
      isVerified: true,
    };
  }
}