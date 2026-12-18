package io.github.omarcifuentes.misfinanzas;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Cuando vuelve el internet, Android corre esto y se suben los avisos que estaban esperando. */
public class Reintento extends JobService {
    @Override
    public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            int n = Buzon.enviar(getApplicationContext(), true);
            // Si falló por algo pasajero (o otro hilo estaba subiendo), Android lo vuelve a correr más tarde, cada vez esperando más.
            boolean otraVez = (n == Buzon.OCUPADO || Buzon.reintentable) && Buzon.pendientes(getApplicationContext()) > 0;
            jobFinished(params, otraVez);
        }, "reintento-avisos").start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return true;
    }
}
