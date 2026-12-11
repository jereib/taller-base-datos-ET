-- ============================================================================
-- OBJETOS PL/SQL PARA LA APLICACION
-- Ejecutar DESPUES de 03_auth.sql
--
-- Convierte los bloques anonimos del proyecto original en objetos
-- reutilizables y parametrizados que el backend puede invocar:
--   * sp_registrar_oferta      <- bloque 01
--   * fn_top3_pujas            <- bloque 02 (devuelve SYS_REFCURSOR)
--   * sp_cerrar_subastas_vencidas <- bloque 03 (devuelve conteos)
-- ============================================================================

SET SERVEROUTPUT ON;

-- ----------------------------------------------------------------------------
-- Registrar una oferta validando estado y plazo de la subasta
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_registrar_oferta (
    p_id_subasta  IN  NUMBER,
    p_id_usuario  IN  NUMBER,
    p_monto       IN  NUMBER,
    p_comentario  IN  VARCHAR2,
    p_id_oferta   OUT NUMBER
) IS
    v_estado    SUBASTA.ID_ESTADO_VENTA%TYPE;
    v_fecha_fin SUBASTA.FECHA_FINALIZACION%TYPE;
    e_subasta_inactiva EXCEPTION;
    e_plazo_expirado   EXCEPTION;
BEGIN
    BEGIN
        SELECT ID_ESTADO_VENTA, FECHA_FINALIZACION
          INTO v_estado, v_fecha_fin
          FROM SUBASTA
         WHERE ID_SUBASTA = p_id_subasta;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RAISE_APPLICATION_ERROR(-20101, 'La subasta no existe.');
    END;

    IF v_estado <> 1 THEN
        RAISE e_subasta_inactiva;
    END IF;

    IF v_fecha_fin <= SYSDATE THEN
        RAISE e_plazo_expirado;
    END IF;

    IF p_monto IS NULL OR p_monto <= 0 THEN
        RAISE_APPLICATION_ERROR(-20102, 'El monto de la oferta debe ser mayor a 0.');
    END IF;

    p_id_oferta := SEQ_OFERTA.NEXTVAL;

    INSERT INTO OFERTA (ID_OFERTA, ID_SUBASTA, ID_USUARIO, MONTO, FECHA_OFERTA, COMENTARIO)
    VALUES (p_id_oferta, p_id_subasta, p_id_usuario, p_monto, SYSTIMESTAMP, p_comentario);

EXCEPTION
    WHEN e_subasta_inactiva THEN
        RAISE_APPLICATION_ERROR(-20103, 'La subasta no esta activa.');
    WHEN e_plazo_expirado THEN
        RAISE_APPLICATION_ERROR(-20104, 'El plazo para ofertar en esta subasta ya vencio.');
END sp_registrar_oferta;
/

-- ----------------------------------------------------------------------------
-- TOP 3 pujas de una subasta (devuelve un cursor para el backend)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_top3_pujas (
    p_id_subasta IN NUMBER
) RETURN SYS_REFCURSOR IS
    v_cur SYS_REFCURSOR;
BEGIN
    OPEN v_cur FOR
        SELECT u.PNOMBRE || ' ' || u.PAPELLIDO AS NOMBRE_COMPLETO,
               o.MONTO,
               TO_CHAR(o.FECHA_OFERTA, 'YYYY-MM-DD HH24:MI:SS') AS FECHA_OFERTA
          FROM OFERTA o
          JOIN USUARIO u ON o.ID_USUARIO = u.ID_USUARIO
         WHERE o.ID_SUBASTA = p_id_subasta
         ORDER BY o.MONTO DESC, o.FECHA_OFERTA ASC
         FETCH FIRST 3 ROWS ONLY;
    RETURN v_cur;
END fn_top3_pujas;
/

-- ----------------------------------------------------------------------------
-- Cierre masivo de subastas vencidas (devuelve conteos al backend)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE PROCEDURE sp_cerrar_subastas_vencidas (
    p_cerradas   OUT NUMBER,
    p_canceladas OUT NUMBER
) IS
    v_pct NUMBER(4,2) := fn_obtener_comision_plataforma();

    CURSOR cur_subastas IS
        SELECT ID_SUBASTA, ID_PRODUCTO, ID_USUARIO
          FROM SUBASTA
         WHERE ID_ESTADO_VENTA = 1
           AND FECHA_FINALIZACION <= SYSDATE;

    v_ganador_id OFERTA.ID_USUARIO%TYPE;
    v_monto      OFERTA.MONTO%TYPE;
    v_comision   NUMBER(12);
    v_id_trans   NUMBER;
BEGIN
    p_cerradas   := 0;
    p_canceladas := 0;

    FOR sub IN cur_subastas LOOP
        v_ganador_id := NULL;

        BEGIN
            SELECT ID_USUARIO, MONTO
              INTO v_ganador_id, v_monto
              FROM OFERTA
             WHERE ID_SUBASTA = sub.ID_SUBASTA
             ORDER BY MONTO DESC, FECHA_OFERTA ASC
             FETCH FIRST 1 ROWS ONLY;
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                v_ganador_id := NULL;
        END;

        IF v_ganador_id IS NULL THEN
            UPDATE SUBASTA SET ID_ESTADO_VENTA = 4 WHERE ID_SUBASTA = sub.ID_SUBASTA;
            p_canceladas := p_canceladas + 1;
        ELSE
            v_comision := ROUND(v_monto * v_pct);
            v_id_trans := SEQ_TRANSACCION.NEXTVAL;

            INSERT INTO TRANSACCION_SUBASTA (
                ID_TRANSACCION, ID_SUBASTA, ID_PRODUCTO, ID_USUARIO_GANADOR,
                ID_USUARIO_VENDEDOR, MONTO_FINAL, COMISION_PLATAFORMA, FECHA_CIERRE
            ) VALUES (
                v_id_trans, sub.ID_SUBASTA, sub.ID_PRODUCTO, v_ganador_id,
                sub.ID_USUARIO, v_monto, v_comision, SYSDATE
            );

            UPDATE SUBASTA  SET ID_ESTADO_VENTA = 3 WHERE ID_SUBASTA = sub.ID_SUBASTA;
            UPDATE PRODUCTO SET ID_ESTADO_VENTA = 3 WHERE ID_PRODUCTO = sub.ID_PRODUCTO;

            p_cerradas := p_cerradas + 1;
        END IF;
    END LOOP;

    COMMIT;
END sp_cerrar_subastas_vencidas;
/

COMMIT;
PROMPT Objetos PL/SQL de la aplicacion creados.
