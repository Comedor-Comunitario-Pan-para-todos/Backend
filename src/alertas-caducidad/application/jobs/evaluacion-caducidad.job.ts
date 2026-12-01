import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import { EvaluarCaducidadLotesUseCase } from '../use-cases/evaluar-caducidad-lotes.use-case.js';

const PRIMER_CICLO_MS = 60_000;
const INTERVALO_EVALUACION_MS = 12 * 60 * 60 * 1000;

@Injectable()
export class EvaluacionCaducidadJob
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(EvaluacionCaducidadJob.name);
  private timer?: ReturnType<typeof setTimeout>;
  private ejecucion?: Promise<unknown>;
  private detenido = false;

  constructor(private readonly evaluarCaducidadUseCase: EvaluarCaducidadLotesUseCase) {}

  onApplicationBootstrap(): void {
    this.programar(PRIMER_CICLO_MS);
  }

  async onModuleDestroy(): Promise<void> {
    this.detenido = true;
    clearTimeout(this.timer);
    await this.ejecucion;
  }

  private programar(esperaMs: number): void {
    this.timer = setTimeout(() => {
      this.ejecucion = this.evaluarCaducidadUseCase
        .execute()
        .catch((error: unknown) =>
          this.logger.error(
            'Error al ejecutar la evaluación periódica de caducidad de lotes',
            error instanceof Error ? error.stack : undefined,
          ),
        )
        .finally(() => {
          if (!this.detenido) {
            this.programar(INTERVALO_EVALUACION_MS);
          }
        });
    }, esperaMs).unref();
  }
}
