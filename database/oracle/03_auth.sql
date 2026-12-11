-- ============================================================================
-- AUTENTICACION Y SEGURIDAD
-- Ejecutar DESPUES de 02_plsql.sql
--
-- Agrega:
--   * Credenciales en USUARIO (EMAIL, PASSWORD_HASH)
--   * Control de bloqueo (CUENTA_BLOQUEADA, INTENTOS_FALLIDOS)
--   * Tabla INTENTO_LOGIN
--   * Trigger que bloquea la cuenta al tercer intento fallido consecutivo
--   * Secuencias para inserciones seguras desde la aplicacion
-- ============================================================================

SET SERVEROUTPUT ON;

-- ----------------------------------------------------------------------------
-- 1. Columnas nuevas en USUARIO (idempotente)
-- ----------------------------------------------------------------------------
DECLARE
    v NUMBER;
BEGIN
    SELECT COUNT(*) INTO v FROM user_tab_columns
     WHERE table_name = 'USUARIO' AND column_name = 'EMAIL';
    IF v = 0 THEN
        EXECUTE IMMEDIATE 'ALTER TABLE USUARIO ADD (EMAIL VARCHAR2(150))';
    END IF;

    SELECT COUNT(*) INTO v FROM user_tab_columns
     WHERE table_name = 'USUARIO' AND column_name = 'PASSWORD_HASH';
    IF v = 0 THEN
        EXECUTE IMMEDIATE 'ALTER TABLE USUARIO ADD (PASSWORD_HASH VARCHAR2(255))';
    END IF;

    SELECT COUNT(*) INTO v FROM user_tab_columns
     WHERE table_name = 'USUARIO' AND column_name = 'CUENTA_BLOQUEADA';
    IF v = 0 THEN
        EXECUTE IMMEDIATE 'ALTER TABLE USUARIO ADD (CUENTA_BLOQUEADA NUMBER(1) DEFAULT 0 NOT NULL)';
    END IF;

    SELECT COUNT(*) INTO v FROM user_tab_columns
     WHERE table_name = 'USUARIO' AND column_name = 'INTENTOS_FALLIDOS';
    IF v = 0 THEN
        EXECUTE IMMEDIATE 'ALTER TABLE USUARIO ADD (INTENTOS_FALLIDOS NUMBER(1) DEFAULT 0 NOT NULL)';
    END IF;

    SELECT COUNT(*) INTO v FROM user_constraints
     WHERE table_name = 'USUARIO' AND constraint_name = 'UQ_USUARIO_EMAIL';
    IF v = 0 THEN
        EXECUTE IMMEDIATE 'ALTER TABLE USUARIO ADD CONSTRAINT UQ_USUARIO_EMAIL UNIQUE (EMAIL)';
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- 2. Tabla de intentos de login
-- ----------------------------------------------------------------------------
BEGIN
    EXECUTE IMMEDIATE 'DROP TABLE INTENTO_LOGIN CASCADE CONSTRAINTS PURGE';
EXCEPTION
    WHEN OTHERS THEN
        IF SQLCODE != -942 THEN RAISE; END IF;
END;
/

CREATE TABLE INTENTO_LOGIN (
    ID_INTENTO NUMBER GENERATED ALWAYS AS IDENTITY,
    ID_USUARIO NUMBER NOT NULL,
    EXITOSO    NUMBER(1) NOT NULL CHECK (EXITOSO IN (0, 1)),
    FECHA      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT PK_INTENTO_LOGIN PRIMARY KEY (ID_INTENTO),
    CONSTRAINT FK_INTENTO_USUARIO FOREIGN KEY (ID_USUARIO)
        REFERENCES USUARIO(ID_USUARIO) ON DELETE CASCADE
);
/

-- ----------------------------------------------------------------------------
-- 3. Trigger: bloquea la cuenta tras 3 intentos fallidos consecutivos
--    (el contador se reinicia con un login exitoso)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE TRIGGER TRG_BLOQUEO_CUENTA
AFTER INSERT ON INTENTO_LOGIN
FOR EACH ROW
BEGIN
    IF :NEW.EXITOSO = 0 THEN
        UPDATE USUARIO
           SET INTENTOS_FALLIDOS = NVL(INTENTOS_FALLIDOS, 0) + 1,
               CUENTA_BLOQUEADA = CASE
                    WHEN NVL(INTENTOS_FALLIDOS, 0) + 1 >= 3 THEN 1
                    ELSE CUENTA_BLOQUEADA
               END
         WHERE ID_USUARIO = :NEW.ID_USUARIO;
    ELSE
        UPDATE USUARIO
           SET INTENTOS_FALLIDOS = 0
         WHERE ID_USUARIO = :NEW.ID_USUARIO;
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- 4. Secuencias para IDs generados por la aplicacion
-- ----------------------------------------------------------------------------
DECLARE
    TYPE t_names IS TABLE OF VARCHAR2(30);
    v_names t_names := t_names(
        'SEQ_USUARIO', 'SEQ_PRODUCTO', 'SEQ_SUBASTA',
        'SEQ_OFERTA', 'SEQ_TRANSACCION', 'SEQ_IMAGEN', 'SEQ_MENSAJE'
    );
BEGIN
    FOR i IN 1 .. v_names.COUNT LOOP
        BEGIN
            EXECUTE IMMEDIATE 'DROP SEQUENCE ' || v_names(i);
        EXCEPTION WHEN OTHERS THEN
            IF SQLCODE != -2289 THEN RAISE; END IF; -- ORA-02289 no existe
        END;
        EXECUTE IMMEDIATE 'CREATE SEQUENCE ' || v_names(i) || ' START WITH 1000 INCREMENT BY 1';
    END LOOP;
END;
/

COMMIT;
PROMPT Autenticacion, trigger de bloqueo y secuencias creados.
